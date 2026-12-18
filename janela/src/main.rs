#![windows_subsystem = "windows"]
use std::{io::{self,BufRead},thread};
use tauri::{Manager,WebviewUrl,WebviewWindowBuilder,WindowEvent};

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let control = app.handle().clone();
            let w = WebviewWindowBuilder::new(app,"main",
                WebviewUrl::External("http://127.0.0.1:47103/".parse()?))
                .title("Kikas • Treinamento")
                .inner_size(1180.,720.).min_inner_size(760.,510.)
                .maximized(true).resizable(true).disable_drag_drop_handler()
                .devtools(false)
                .on_navigation(move |url| {
                    if url.origin().ascii_serialization() != "http://127.0.0.1:47103" {return false}
                    match url.path() {
                        "/" | "/index.html" => true,
                        "/__fechar" => {control.exit(0);false},
                        "/__tela" => {
                            if let Some(j)=control.get_webview_window("main"){
                                let _=j.set_fullscreen(!j.is_fullscreen().unwrap_or(false));
                            }
                            false
                        },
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
                for linha in io::stdin().lock().lines().map_while(Result::ok){
                    if linha=="mostrar" {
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
