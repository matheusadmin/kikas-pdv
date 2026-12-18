#![windows_subsystem = "windows"]
use std::{io::{self,BufRead},thread};
use tauri::{LogicalSize,WebviewUrl,WebviewWindowBuilder,WindowEvent};

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let control = app.handle().clone();
            let w = WebviewWindowBuilder::new(app,"main",
                WebviewUrl::External("http://127.0.0.1:47103/".parse()?))
                .title("Kikas • Treinamento")
                .inner_size(420.,480.).center()
                .resizable(false).disable_drag_drop_handler()
                .devtools(false)
                .on_navigation(move |url| {
                    if url.origin().ascii_serialization() != "http://127.0.0.1:47103" {return false}
                    match url.path() {
                        "/" | "/index.html" => true,
                        "/__fechar" => {control.exit(0);false},
                        _ => false
                    }
                }).build()?;
            let janela=w.clone();
            w.on_window_event(move |event|{
                if let WindowEvent::CloseRequested {api,..}=event{
                    api.prevent_close();
                    let _=janela.eval("if(window.kikasFechar){window.kikasFechar()}else{location.href='http://127.0.0.1:47103/__fechar'}");
                }
            });
            let host=app.handle().clone();
            thread::spawn(move || {
                let mut painel=false;
                for linha in io::stdin().lock().lines().map_while(Result::ok){
                    if linha=="fechar" {break}
                    if linha=="painel" && !painel {
                        let _=w.set_resizable(true);
                        let _=w.set_min_size(Some(LogicalSize::new(760.,510.)));
                        let _=w.set_size(LogicalSize::new(1180.,720.));
                        let _=w.center();
                        let _=w.maximize();
                        painel=true;
                    } else if linha=="login" && painel {
                        let _=w.set_fullscreen(false);
                        let _=w.unmaximize();
                        let _=w.set_min_size(None::<LogicalSize<f64>>);
                        let _=w.set_size(LogicalSize::new(420.,480.));
                        let _=w.set_resizable(false);
                        let _=w.center();
                        painel=false;
                    } else if linha=="tela" && painel {
                        let _=w.set_fullscreen(!w.is_fullscreen().unwrap_or(false));
                    } else if linha=="mostrar" {
                        let _=w.unminimize();
                        let _=w.show();
                        let _=w.set_focus();
                    }
                }
                host.exit(0);
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Erro ao iniciar janela Kikas WebView2");
}
