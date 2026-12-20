BEGIN;
CREATE TABLE IF NOT EXISTS loja(
 id int PRIMARY KEY CHECK(id=1),
 nome text NOT NULL DEFAULT 'Kikas',
 cnpj text NOT NULL DEFAULT '',
 endereco text NOT NULL DEFAULT '',
 telefone text NOT NULL DEFAULT ''
);
INSERT INTO loja(id) VALUES(1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS operador(
 nome text PRIMARY KEY CHECK(nome<>'' AND length(nome)<=40),
 segredo text NOT NULL,
 papel text NOT NULL DEFAULT 'caixa' CHECK(papel IN ('caixa','dono')),
 ativo boolean NOT NULL DEFAULT true
);
ALTER TABLE operador DROP CONSTRAINT IF EXISTS operador_nome_check;
ALTER TABLE operador ADD COLUMN IF NOT EXISTS papel text NOT NULL DEFAULT 'caixa';
ALTER TABLE operador ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
UPDATE operador SET papel='dono' WHERE nome='Proprietária';
ALTER TABLE operador DROP CONSTRAINT IF EXISTS operador_nome_check;
ALTER TABLE operador ADD CONSTRAINT operador_nome_check CHECK(nome<>'' AND length(nome)<=40);
ALTER TABLE operador DROP CONSTRAINT IF EXISTS operador_papel_check;
ALTER TABLE operador ADD CONSTRAINT operador_papel_check CHECK(papel IN ('caixa','dono'));

-- A aplicação não consulta operador.segredo. A verificação do hash ocorre
-- dentro de funções com privilégios do proprietário e retorno mínimo.
CREATE OR REPLACE FUNCTION kikas_salt(p_nome text) RETURNS text
LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
 SELECT substring(segredo FROM '^([^:]+):')
 FROM public.operador
 WHERE nome=p_nome AND ativo
$$;
CREATE OR REPLACE FUNCTION kikas_validar(p_nome text,p_hash text) RETURNS text
LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
 SELECT papel
 FROM public.operador
 WHERE nome=p_nome AND ativo AND segredo=p_hash
$$;
REVOKE ALL ON FUNCTION kikas_salt(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION kikas_validar(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION kikas_salt(text) TO kikas_local;
GRANT EXECUTE ON FUNCTION kikas_validar(text,text) TO kikas_local;

CREATE TABLE IF NOT EXISTS turno(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 aberto timestamptz NOT NULL DEFAULT clock_timestamp(), fundo bigint NOT NULL CHECK(fundo>=0),
 anterior bigint, fechado timestamptz, contado bigint, remanescente bigint, esperado bigint,
 motivo text, conferido timestamptz, parecer text,
 CHECK (fechado IS NULL OR (contado>=0 AND remanescente BETWEEN 0 AND contado))
);
CREATE UNIQUE INDEX IF NOT EXISTS apenas_um ON turno ((true)) WHERE fechado IS NULL;

CREATE SEQUENCE IF NOT EXISTS produto_id_seq;
CREATE TABLE IF NOT EXISTS produto(
 id int PRIMARY KEY DEFAULT nextval('produto_id_seq'),
 nome text NOT NULL CHECK(nome<>'' AND length(nome)<=80),
 preco bigint NOT NULL CHECK(preco>0),
 setor text NOT NULL DEFAULT 'Bar',
 ativo boolean NOT NULL DEFAULT true
);
ALTER TABLE produto ALTER COLUMN id SET DEFAULT nextval('produto_id_seq');
ALTER SEQUENCE produto_id_seq OWNED BY produto.id;
ALTER TABLE produto ADD COLUMN IF NOT EXISTS setor text NOT NULL DEFAULT 'Bar';
ALTER TABLE produto ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;
INSERT INTO produto(id,nome,preco,setor) VALUES
 (1,'Água mineral',300,'Bar'),(2,'Refrigerante lata',600,'Bar'),(3,'Suco de uva',800,'Bar'),
 (4,'Refrigerante 2 L',1400,'Bar'),(5,'Batata frita',1800,'Fritadeira'),
 (6,'X-salada',2000,'Chapa'),(7,'Pizza de queijo M',5000,'Pizzaria')
ON CONFLICT DO NOTHING;
SELECT setval('produto_id_seq',GREATEST(7,(SELECT coalesce(max(id),1) FROM produto)));

CREATE TABLE IF NOT EXISTS movimento(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, turno bigint NOT NULL REFERENCES turno,
 hora timestamptz NOT NULL DEFAULT clock_timestamp(), autor text NOT NULL REFERENCES operador,
 tipo text NOT NULL CHECK(tipo IN ('venda','sangria','reforço')), descricao text NOT NULL,
 valor bigint NOT NULL CHECK(valor>0), recebido bigint, itens jsonb,
 CHECK(tipo<>'venda' OR (recebido IS NOT NULL AND recebido>=valor AND itens IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS por_turno ON movimento(turno,id);

CREATE TABLE IF NOT EXISTS recibo(
 chave uuid PRIMARY KEY, autor text NOT NULL, pedido jsonb NOT NULL, resposta jsonb NOT NULL
);
CREATE OR REPLACE VIEW resumo AS
SELECT t.*,coalesce(m.vendas,0)::bigint vendas, coalesce(m.saidas,0)::bigint saidas,coalesce(m.entradas,0)::bigint entradas,
 (t.fundo+coalesce(m.vendas,0)+coalesce(m.entradas,0)-coalesce(m.saidas,0))::bigint saldo,
 coalesce(m.n,0) AS versao
FROM turno t LEFT JOIN LATERAL (
 SELECT sum(valor) FILTER(WHERE tipo='venda') vendas,sum(valor) FILTER(WHERE tipo='sangria') saidas,
 sum(valor) FILTER(WHERE tipo='reforço') entradas,count(*) n FROM movimento WHERE turno=t.id
) m ON true;

CREATE TABLE IF NOT EXISTS cliente(
 telefone text PRIMARY KEY, nome text NOT NULL, enderecos text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS rascunho(
 turno bigint REFERENCES turno, lugar int CHECK(lugar BETWEEN 1 AND 3),
 revisao uuid NOT NULL, dados jsonb NOT NULL, PRIMARY KEY(turno,lugar)
);
CREATE TABLE IF NOT EXISTS pedido(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, turno bigint REFERENCES turno NOT NULL,
 dados jsonb NOT NULL, total bigint NOT NULL, itens jsonb NOT NULL, criado timestamptz NOT NULL DEFAULT now(),
 pagamento bigint UNIQUE REFERENCES movimento
);
CREATE TABLE IF NOT EXISTS preparo(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, pedido bigint NOT NULL REFERENCES pedido,
 setor text NOT NULL, produto text NOT NULL, quantidade int NOT NULL, pronto timestamptz
);

CREATE OR REPLACE FUNCTION atendimento(u text,p jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
 k uuid:=(p->>'chave')::uuid; op text:=p->>'acao'; r recibo; t resumo;
 l int:=(p->>'lugar')::int; d jsonb:=p->'dados'; ras rascunho; ped pedido;
 soma bigint; lista jsonb; taxa int; tel text:=d->>'telefone'; ender text:=d->>'endereco';
BEGIN
 PERFORM pg_advisory_xact_lock(47103);
 IF NOT EXISTS(SELECT 1 FROM operador WHERE nome=u AND papel='caixa' AND ativo) THEN RAISE EXCEPTION 'KIKAS Perfil sem autorização.'; END IF;
 SELECT * INTO r FROM recibo WHERE chave=k;
 IF FOUND THEN
  IF r.autor<>u OR r.pedido<>p THEN RAISE EXCEPTION 'KIKAS Chave reutilizada.'; END IF;
  RETURN r.resposta;
 END IF;
 SELECT * INTO t FROM resumo WHERE fechado IS NULL;
 IF t.id IS NULL OR t.id IS DISTINCT FROM (p->>'turno')::bigint THEN RAISE EXCEPTION 'KIKAS Atualize o turno.'; END IF;
 r.resposta:='{}';
 IF op='pronto' THEN
  UPDATE preparo a SET pronto=now() FROM pedido b WHERE a.pedido=b.id AND b.turno=t.id AND a.id=(p->>'id')::bigint AND a.pronto IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'KIKAS Preparo já atualizado ou inexistente.'; END IF;
 ELSIF op='receber' THEN
  SELECT * INTO ped FROM pedido WHERE id=(p->>'id')::bigint AND turno=t.id AND pagamento IS NULL;
  IF NOT FOUND OR t.versao IS DISTINCT FROM (p->>'versao')::bigint OR (p->>'valor')::bigint NOT BETWEEN ped.total AND ped.total+t.saldo THEN
   RAISE EXCEPTION 'KIKAS Atualize a lista e confira o valor recebido e o troco disponível.';
  END IF;
  lista:=ped.itens;
  taxa:=(ped.dados->>'taxa')::int;
  IF taxa>0 THEN lista:=lista||jsonb_build_array(jsonb_build_object('nome','Entrega','preco',taxa,'q',1)); END IF;
  INSERT INTO movimento(turno,autor,tipo,descricao,valor,recebido,itens)
   VALUES(t.id,u,'venda',concat(ped.dados->>'canal',' #',ped.id),ped.total,(p->>'valor')::bigint,lista)
   RETURNING id INTO ped.pagamento;
  UPDATE pedido SET pagamento=ped.pagamento WHERE id=ped.id;
  r.resposta:=jsonb_build_object('movimento',ped.pagamento);
 ELSE
  SELECT * INTO ras FROM rascunho WHERE turno=t.id AND lugar=l;
  IF ras.revisao IS DISTINCT FROM (p->>'revisao')::uuid THEN RAISE EXCEPTION 'KIKAS Rascunho alterado em outra tela. Recarregue antes de continuar.'; END IF;
  IF op='guardar' THEN
   INSERT INTO rascunho VALUES(t.id,l,k,d) ON CONFLICT(turno,lugar) DO UPDATE SET revisao=k,dados=d;
  ELSIF op='descartar' THEN
   DELETE FROM rascunho WHERE turno=t.id AND lugar=l;
  ELSIF op='confirmar' THEN
   IF ras.dados IS DISTINCT FROM d THEN RAISE EXCEPTION 'KIKAS Salve antes de confirmar.'; END IF;
   SELECT sum(c.preco*x.q),jsonb_agg(jsonb_build_object('nome',c.nome,'preco',c.preco,'q',x.q,'setor',c.setor) ORDER BY c.id)
    INTO soma,lista FROM jsonb_to_recordset(d->'itens') x(id int,q int) JOIN produto c USING(id) WHERE c.ativo;
   IF soma IS NULL OR jsonb_array_length(lista)<>jsonb_array_length(d->'itens') OR soma+(d->>'taxa')::int IS DISTINCT FROM (p->>'total')::bigint THEN
    RAISE EXCEPTION 'KIKAS Revise os itens e o total.';
   END IF;
   IF tel<>'' THEN
    INSERT INTO cliente VALUES(tel,d->>'nome',CASE WHEN ender='' THEN '{}'::text[] ELSE ARRAY[ender] END)
    ON CONFLICT(telefone) DO UPDATE SET enderecos=CASE WHEN ender='' OR ender=ANY(cliente.enderecos) THEN cliente.enderecos ELSE array_append(cliente.enderecos,ender) END
    WHERE lower(cliente.nome)=lower(excluded.nome);
    IF NOT FOUND THEN RAISE EXCEPTION 'KIKAS Telefone já cadastrado com outro nome. Busque o cliente.'; END IF;
   END IF;
   INSERT INTO pedido(turno,dados,total,itens) VALUES(t.id,d,(p->>'total')::bigint,lista) RETURNING id INTO ped.id;
   INSERT INTO preparo(pedido,setor,produto,quantidade) SELECT ped.id,x.setor,x.nome,x.q FROM jsonb_to_recordset(lista) x(setor text,nome text,q int);
   DELETE FROM rascunho WHERE turno=t.id AND lugar=l;
   r.resposta:=jsonb_build_object('pedido',ped.id);
  ELSE RAISE EXCEPTION 'KIKAS Ação desconhecida.'; END IF;
 END IF;
 INSERT INTO recibo VALUES(k,u,p,r.resposta);
 RETURN r.resposta;
END $$;

CREATE OR REPLACE FUNCTION aplicar(u text, p jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
 k uuid := (p->>'chave')::uuid; op text:=p->>'acao'; r recibo; t resumo; ultimo turno;
 v bigint:=(p->>'valor')::bigint; rem bigint:=(p->>'manter')::bigint; soma bigint; lista jsonb;
 nota text:=trim(coalesce(p->>'motivo','')); ref bigint; mov bigint;
BEGIN
 PERFORM pg_advisory_xact_lock(47103);
 SELECT * INTO r FROM recibo WHERE chave=k;
 IF FOUND THEN
  IF r.autor<>u OR r.pedido<>p THEN RAISE EXCEPTION 'KIKAS Chave já usada com outros dados.'; END IF;
  RETURN r.resposta;
 END IF;
 IF (op='conferir' AND NOT EXISTS(SELECT 1 FROM operador WHERE nome=u AND papel='dono' AND ativo))
  OR (op<>'conferir' AND NOT EXISTS(SELECT 1 FROM operador WHERE nome=u AND papel='caixa' AND ativo)) THEN
  RAISE EXCEPTION 'KIKAS Operação sem permissão para este perfil.';
 END IF;
 SELECT * INTO t FROM resumo WHERE fechado IS NULL;
 IF op='abrir' THEN
  SELECT * INTO ultimo FROM turno ORDER BY id DESC LIMIT 1;
  IF t.id IS NOT NULL OR coalesce(ultimo.id,0) IS DISTINCT FROM (p->>'anterior')::bigint THEN
   RAISE EXCEPTION 'KIKAS O turno mudou. Atualize antes de abrir.';
  END IF;
  IF ultimo.remanescente IS NOT NULL AND v<>ultimo.remanescente AND nota='' THEN RAISE EXCEPTION 'KIKAS Justifique a diferença inicial.'; END IF;
  INSERT INTO turno(fundo,anterior,motivo) VALUES(v,ultimo.remanescente,nota) RETURNING id INTO ref;
 ELSIF op='conferir' THEN
  UPDATE turno SET conferido=clock_timestamp(),parecer=nota WHERE id=(p->>'turno')::bigint AND fechado IS NOT NULL AND conferido IS NULL AND nota<>'' RETURNING id INTO ref;
  IF NOT FOUND THEN RAISE EXCEPTION 'KIKAS Informe o parecer de um turno fechado ainda não conferido.'; END IF;
 ELSE
  IF t.id IS NULL OR t.id IS DISTINCT FROM (p->>'turno')::bigint OR t.versao IS DISTINCT FROM (p->>'versao')::bigint THEN
   RAISE EXCEPTION 'KIKAS Caixa alterado em outra tela. Confira os movimentos e tente novamente.';
  END IF;
  ref:=t.id;
  IF op='venda' THEN
   SELECT sum(c.preco*x.q),jsonb_agg(jsonb_build_object('nome',c.nome,'q',x.q,'preco',c.preco) ORDER BY c.id)
    INTO soma,lista FROM jsonb_to_recordset(p->'itens') AS x(id int,q int) JOIN produto c USING(id) WHERE x.q BETWEEN 1 AND 99 AND c.ativo;
   IF soma IS NULL OR jsonb_array_length(lista)<>jsonb_array_length(p->'itens') OR soma IS DISTINCT FROM (p->>'total')::bigint OR v<soma OR v-soma>t.saldo THEN
    RAISE EXCEPTION 'KIKAS Confira itens, preço, pagamento e troco disponível.';
   END IF;
   INSERT INTO movimento(turno,autor,tipo,descricao,valor,recebido,itens) VALUES(ref,u,op,'Balcão',soma,v,lista) RETURNING id INTO mov;
  ELSIF op IN ('sangria','reforço') THEN
   IF nota='' OR v<=0 OR (op='sangria' AND v>t.saldo) THEN RAISE EXCEPTION 'KIKAS Revise o valor, o saldo e o motivo.'; END IF;
   INSERT INTO movimento(turno,autor,tipo,descricao,valor) VALUES(ref,u,op,nota,v) RETURNING id INTO mov;
  ELSIF op='fechar' THEN
   IF EXISTS(SELECT FROM rascunho WHERE turno=t.id) OR EXISTS(SELECT FROM pedido p1 LEFT JOIN preparo a ON a.pedido=p1.id WHERE p1.turno=t.id AND (p1.pagamento IS NULL OR a.pronto IS NULL)) THEN
    RAISE EXCEPTION 'KIKAS Resolva rascunhos, pagamentos e preparos antes de fechar.';
   END IF;
   IF rem IS NULL OR rem>v OR (v<>t.saldo AND nota='') THEN RAISE EXCEPTION 'KIKAS Confira o fundo e justifique eventual diferença.'; END IF;
   UPDATE turno SET contado=v,esperado=t.saldo,remanescente=rem,fechado=clock_timestamp(),motivo=concat_ws(' • ',nullif(motivo,''),nullif(nota,'')) WHERE id=ref;
  ELSE RAISE EXCEPTION 'KIKAS Ação inválida.'; END IF;
 END IF;
 r.resposta:=jsonb_build_object('turno',ref,'movimento',mov);
 INSERT INTO recibo VALUES(k,u,p,r.resposta);
 RETURN r.resposta;
END $$;
COMMIT;
