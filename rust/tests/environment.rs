//! On its own, as the environment is that of the whole process.

use std::{
    env,
    io::{Read, Write},
    net::TcpListener,
    thread,
};

use bromate::Client;

#[test]
fn takes_key_and_address_from_the_environment() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = format!("http://{}/", listener.local_addr().unwrap());
    // SAFETY: Nothing else runs yet.
    unsafe {
        env::set_var("BROMATE_API_KEY", "");
        env::set_var("BROMATE_BASE_URL", address);
    }
    let error = Client::from_env().unwrap_err();
    assert!(error.to_string().contains("under “Who has access”"));

    // SAFETY: As before.
    unsafe { env::set_var("BROMATE_API_KEY", "from-environment") };
    let bromate = Client::from_env().unwrap();
    let request = thread::spawn(move || {
        let (mut socket, _) = listener.accept().unwrap();
        let mut request = vec![0; 1024];
        let length = socket.read(&mut request).unwrap();
        let answer = "HTTP/1.1 200 \r\ncontent-length: 11\r\n\r\n{\"data\":[]}";
        socket.write_all(answer.as_bytes()).unwrap();
        String::from_utf8_lossy(&request[..length]).into_owned()
    });
    let runtime = tokio::runtime::Runtime::new().unwrap();
    runtime.block_on(bromate.browsers().list()).unwrap();
    let request = request.join().unwrap();
    assert!(request.starts_with("GET /v1/browsers "), "{request}");
    assert!(request.contains("authorization: Bearer from-environment"));
}
