#![cfg_attr(not(windows), allow(dead_code))]

#[cfg(windows)]
mod cng {
    use std::ffi::c_void;
    use std::ptr::{null, null_mut};

    type Handle = usize;
    type Status = i32;

    const NTE_EXISTS: Status = 0x8009_000F_u32 as i32;
    const NCRYPT_LENGTH_PROPERTY: &str = "Length";
    const NCRYPT_EXPORT_POLICY_PROPERTY: &str = "Export Policy";
    const NCRYPT_ECCPUBLIC_BLOB: &str = "ECCPUBLICBLOB";
    const BCRYPT_SHA256_ALGORITHM: &str = "SHA256";
    const BCRYPT_OBJECT_LENGTH: &str = "ObjectLength";
    const BCRYPT_ECDSA_PUBLIC_P256_MAGIC: u32 = 0x3153_4345;
    const KEY_NAME: &str = "KikasPDV.DeviceIdentity.v1";
    const PROVIDER: &str = "Microsoft Platform Crypto Provider";

    #[link(name = "ncrypt")]
    extern "system" {
        fn NCryptOpenStorageProvider(provider: *mut Handle, name: *const u16, flags: u32) -> Status;
        fn NCryptCreatePersistedKey(
            provider: Handle, key: *mut Handle, algorithm: *const u16,
            name: *const u16, legacy_spec: u32, flags: u32,
        ) -> Status;
        fn NCryptOpenKey(provider: Handle, key: *mut Handle, name: *const u16, legacy_spec: u32, flags: u32) -> Status;
        fn NCryptSetProperty(object: Handle, property: *const u16, input: *const u8, input_len: u32, flags: u32) -> Status;
        fn NCryptGetProperty(object: Handle, property: *const u16, output: *mut u8, output_len: u32, result_len: *mut u32, flags: u32) -> Status;
        fn NCryptFinalizeKey(key: Handle, flags: u32) -> Status;
        fn NCryptExportKey(
            key: Handle, export_key: Handle, blob_type: *const u16, parameters: *const c_void,
            output: *mut u8, output_len: u32, result_len: *mut u32, flags: u32,
        ) -> Status;
        fn NCryptSignHash(
            key: Handle, padding: *mut c_void, hash: *const u8, hash_len: u32,
            signature: *mut u8, signature_len: u32, result_len: *mut u32, flags: u32,
        ) -> Status;
        fn NCryptFreeObject(object: Handle) -> Status;
    }

    #[link(name = "bcrypt")]
    extern "system" {
        fn BCryptOpenAlgorithmProvider(algorithm: *mut Handle, name: *const u16, implementation: *const u16, flags: u32) -> Status;
        fn BCryptGetProperty(object: Handle, property: *const u16, output: *mut u8, output_len: u32, result_len: *mut u32, flags: u32) -> Status;
        fn BCryptCreateHash(algorithm: Handle, hash: *mut Handle, hash_object: *mut u8, hash_object_len: u32, secret: *mut u8, secret_len: u32, flags: u32) -> Status;
        fn BCryptHashData(hash: Handle, input: *mut u8, input_len: u32, flags: u32) -> Status;
        fn BCryptFinishHash(hash: Handle, output: *mut u8, output_len: u32, flags: u32) -> Status;
        fn BCryptDestroyHash(hash: Handle) -> Status;
        fn BCryptCloseAlgorithmProvider(algorithm: Handle, flags: u32) -> Status;
    }

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn check(status: Status, operation: &str) -> Result<(), String> {
        if status == 0 { Ok(()) } else { Err(format!("{operation} falhou (NTSTATUS 0x{:08X})", status as u32)) }
    }

    fn open_key() -> Result<(Handle, Handle), String> {
        let mut provider = 0;
        let provider_name = wide(PROVIDER);
        unsafe { check(NCryptOpenStorageProvider(&mut provider, provider_name.as_ptr(), 0), "Abrir provedor TPM")?; }

        let mut key = 0;
        let algorithm = wide("ECDSA_P256");
        let key_name = wide(KEY_NAME);
        let create_status = unsafe {
            NCryptCreatePersistedKey(provider, &mut key, algorithm.as_ptr(), key_name.as_ptr(), 0, 0)
        };

        if create_status == 0 {
            let length_name = wide(NCRYPT_LENGTH_PROPERTY);
            let length: u32 = 256;
            let set_length = unsafe {
                NCryptSetProperty(key, length_name.as_ptr(), &length as *const u32 as *const u8, 4, 0)
            };
            if let Err(error) = check(set_length, "Configurar chave P-256") {
                unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
                return Err(error);
            }

            // Zero export policy: nenhuma permissão de exportação da chave privada.
            let export_name = wide(NCRYPT_EXPORT_POLICY_PROPERTY);
            let export_policy: u32 = 0;
            let set_policy = unsafe {
                NCryptSetProperty(key, export_name.as_ptr(), &export_policy as *const u32 as *const u8, 4, 0)
            };
            if let Err(error) = check(set_policy, "Restringir exportação da chave") {
                unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
                return Err(error);
            }

            let finalized = unsafe { NCryptFinalizeKey(key, 0) };
            if let Err(error) = check(finalized, "Finalizar chave TPM") {
                unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
                return Err(error);
            }
        } else if create_status == NTE_EXISTS {
            let opened = unsafe { NCryptOpenKey(provider, &mut key, key_name.as_ptr(), 0, 0) };
            if let Err(error) = check(opened, "Abrir chave TPM existente") {
                unsafe { NCryptFreeObject(provider); }
                return Err(error);
            }
        } else {
            unsafe { NCryptFreeObject(provider); }
            return Err(format!("Criar chave TPM falhou (NTSTATUS 0x{:08X})", create_status as u32));
        }

        let policy_name = wide(NCRYPT_EXPORT_POLICY_PROPERTY);
        let mut policy = u32::MAX;
        let mut policy_len = 0u32;
        let policy_status = unsafe {
            NCryptGetProperty(key, policy_name.as_ptr(), &mut policy as *mut u32 as *mut u8, 4, &mut policy_len, 0)
        };
        if let Err(error) = check(policy_status, "Verificar política de exportação da chave") {
            unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
            return Err(error);
        }
        if policy_len != 4 || policy != 0 {
            unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
            return Err("A chave TPM existente permite exportação; recusando uso".into());
        }

        Ok((provider, key))
    }

    pub(super) fn b64url(bytes: &[u8]) -> String {
        const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
        let mut out = String::with_capacity((bytes.len() * 4 + 2) / 3);
        for chunk in bytes.chunks(3) {
            let a = chunk[0] as u32;
            let b = *chunk.get(1).unwrap_or(&0) as u32;
            let c = *chunk.get(2).unwrap_or(&0) as u32;
            let n = (a << 16) | (b << 8) | c;
            out.push(TABLE[((n >> 18) & 63) as usize] as char);
            out.push(TABLE[((n >> 12) & 63) as usize] as char);
            if chunk.len() > 1 { out.push(TABLE[((n >> 6) & 63) as usize] as char); }
            if chunk.len() > 2 { out.push(TABLE[(n & 63) as usize] as char); }
        }
        out
    }

    fn public_xy(key: Handle) -> Result<(String, String), String> {
        let blob_type = wide(NCRYPT_ECCPUBLIC_BLOB);
        let mut blob = [0u8; 72];
        let mut used = 0u32;
        let status = unsafe {
            NCryptExportKey(key, 0, blob_type.as_ptr(), null(), blob.as_mut_ptr(), blob.len() as u32, &mut used, 0)
        };
        check(status, "Exportar somente a chave pública")?;
        if used != 72 { return Err("Tamanho inesperado do bloco público TPM".into()); }
        let magic = u32::from_le_bytes(blob[0..4].try_into().unwrap());
        let key_size = u32::from_le_bytes(blob[4..8].try_into().unwrap());
        if magic != BCRYPT_ECDSA_PUBLIC_P256_MAGIC || key_size != 32 {
            return Err("O TPM não retornou uma chave ECDSA P-256 válida".into());
        }
        Ok((b64url(&blob[8..40]), b64url(&blob[40..72])))
    }

    fn sha256(data: &[u8]) -> Result<[u8; 32], String> {
        let mut algorithm = 0;
        let name = wide(BCRYPT_SHA256_ALGORITHM);
        unsafe { check(BCryptOpenAlgorithmProvider(&mut algorithm, name.as_ptr(), null(), 0), "Abrir SHA-256")?; }
        let property = wide(BCRYPT_OBJECT_LENGTH);
        let mut object_len = 0u32;
        let mut returned = 0u32;
        let prop_status = unsafe {
            BCryptGetProperty(algorithm, property.as_ptr(), &mut object_len as *mut u32 as *mut u8, 4, &mut returned, 0)
        };
        if let Err(error) = check(prop_status, "Consultar buffer SHA-256") {
            unsafe { BCryptCloseAlgorithmProvider(algorithm, 0); }
            return Err(error);
        }
        let mut object = vec![0u8; object_len as usize];
        let mut hash = 0;
        let create = unsafe {
            BCryptCreateHash(algorithm, &mut hash, object.as_mut_ptr(), object.len() as u32, null_mut(), 0, 0)
        };
        if let Err(error) = check(create, "Criar SHA-256") {
            unsafe { BCryptCloseAlgorithmProvider(algorithm, 0); }
            return Err(error);
        }
        let mut input = data.to_vec();
        let hashed = unsafe { BCryptHashData(hash, input.as_mut_ptr(), input.len() as u32, 0) };
        let mut digest = [0u8; 32];
        let finished = if hashed == 0 {
            unsafe { BCryptFinishHash(hash, digest.as_mut_ptr(), digest.len() as u32, 0) }
        } else { hashed };
        unsafe { BCryptDestroyHash(hash); BCryptCloseAlgorithmProvider(algorithm, 0); }
        check(finished, "Calcular SHA-256")?;
        Ok(digest)
    }

    pub fn public_key() -> Result<String, String> {
        let (provider, key) = open_key()?;
        let result = public_xy(key).map(|(x, y)| {
            format!(
                "{{\"provider\":\"{}\",\"algorithm\":\"ECDSA_P256\",\"keyName\":\"{}\",\"kty\":\"EC\",\"crv\":\"P-256\",\"x\":\"{}\",\"y\":\"{}\"}}",
                PROVIDER, KEY_NAME, x, y
            )
        });
        unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
        result
    }

    pub fn sign(message: &[u8]) -> Result<String, String> {
        if message.is_empty() || message.len() > 4096 {
            return Err("Desafio vazio ou maior que 4096 bytes".into());
        }
        let digest = sha256(message)?;
        let (provider, key) = open_key()?;
        let mut required = 0u32;
        let first = unsafe { NCryptSignHash(key, null_mut(), digest.as_ptr(), digest.len() as u32, null_mut(), 0, &mut required, 0) };
        if let Err(error) = check(first, "Consultar tamanho da assinatura TPM") {
            unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
            return Err(error);
        }
        if required != 64 {
            unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
            return Err(format!("Tamanho de assinatura ECDSA inesperado: {required}"));
        }
        let mut signature = vec![0u8; required as usize];
        let signed = unsafe {
            NCryptSignHash(key, null_mut(), digest.as_ptr(), digest.len() as u32, signature.as_mut_ptr(), required, &mut required, 0)
        };
        unsafe { NCryptFreeObject(key); NCryptFreeObject(provider); }
        check(signed, "Assinar desafio com TPM")?;
        if required != 64 { return Err("Assinatura ECDSA retornou tamanho inválido".into()); }
        Ok(b64url(&signature))
    }
}

#[cfg(windows)]
fn main() {
    use std::io::{self, Read};
    let result = match std::env::args().nth(1).as_deref() {
        Some("public-key") => cng::public_key(),
        Some("sign") => {
            let mut message = Vec::new();
            match io::stdin().take(4097).read_to_end(&mut message) {
                Ok(_) => cng::sign(&message),
                Err(_) => Err("Não foi possível ler o desafio".into()),
            }
        }
        _ => Err("Uso: kikas-dispositivo.exe public-key | sign (desafio via stdin)".into()),
    };
    match result {
        Ok(value) => println!("{value}"),
        Err(error) => {
            eprintln!("{error}");
            std::process::exit(2);
        }
    }
}

#[cfg(not(windows))]
fn main() {
    eprintln!("O utilitário de identidade do Kikas requer Windows e TPM compatível.");
    std::process::exit(2);
}

#[cfg(test)]
mod tests {
    use super::cng::b64url;

    #[test]
    fn encodes_base64url_without_padding() {
        assert_eq!(b64url(b"foo"), "Zm9v");
        assert_eq!(b64url(b"f"), "Zg");
        assert_eq!(b64url(b"fo"), "Zm8");
        assert_eq!(b64url(&[0xfb, 0xff]), "-_8");
    }
}
