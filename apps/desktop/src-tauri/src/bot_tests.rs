use super::*;
use serde_json::{json, Value};
use tokio::{io::{AsyncReadExt, AsyncWriteExt}, net::TcpListener};

async fn mock(responses: Vec<(&str, u16, Value)>) -> BotApi {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let mut api = BotApi::new("test-token-not-a-real-secret").unwrap();
    api.base = format!("http://{}", listener.local_addr().unwrap());
    let responses: Vec<_> = responses.into_iter().map(|(path, status, body)| (path.to_owned(), status, body)).collect();
    tokio::spawn(async move {
        for (path, status, body) in responses {
            let (mut socket, _) = listener.accept().await.unwrap();
            let mut request = vec![0; 4096];
            let count = socket.read(&mut request).await.unwrap();
            assert!(String::from_utf8_lossy(&request[..count]).starts_with(&format!("GET {path} HTTP/1.1")));
            let body = body.to_string();
            socket.write_all(format!("HTTP/1.1 {status} Test\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).as_bytes()).await.unwrap();
        }
    });
    api
}

#[tokio::test]
async fn highest_role_everyone_and_duplicate_members() {
    let guild = json!({"id":"1","name":"Server A","roles":[
        {"id":"1","name":"@everyone","position":0},
        {"id":"4","name":"Moderator","position":5},
        {"id":"3","name":"Admin","position":5}
    ]});
    let mut api = mock(vec![
        ("/guilds/1",200,guild),
        ("/guilds/1/members/2",200,json!({"roles":["4","3"]})),
        ("/guilds/1/members/5",200,json!({"roles":[]})),
        ("/guilds/1/members/6",404,json!({}))
    ]).await;
    let result = api.roles("1", &["2".into(),"5".into(),"2".into(),"6".into()], || true).await.unwrap();
    assert_eq!(result.profile.roles.iter().map(|r| r.id.as_str()).collect::<Vec<_>>(), vec!["3","4","1"]);
    assert_eq!(result.profile.assignments["2"], "3");
    assert_eq!(result.profile.assignments["5"], "1");
    assert!(!result.profile.assignments.contains_key("6"));
}

#[tokio::test]
async fn identity_and_least_privilege_invite() {
    let mut api = mock(vec![("/applications/@me",200,json!({"id":"1234","name":"CallPanel"}))]).await;
    let identity = api.identity().await.unwrap();
    assert!(identity.invite_url.contains("client_id=1234&scope=bot&permissions=0&integration_type=0"));
    assert_eq!(api.identity().await.unwrap().id, "1234");
}

#[tokio::test]
async fn rate_limit_is_exposed_without_retrying_early() {
    let mut api = mock(vec![("/applications/@me",429,json!({"retry_after": 60.0, "global": true}))]).await;
    let error = api.identity().await.err().unwrap();
    assert_eq!(error.code, "rate-limit");
    assert!(error.retry_after_ms >= 60000);
    assert_eq!(api.identity().await.err().unwrap().code, "rate-limit");
}

#[tokio::test]
async fn errors_never_include_discord_response_or_token() {
    let mut api = mock(vec![("/applications/@me",401,json!({"message":"test-token-not-a-real-secret"}))]).await;
    let error = serde_json::to_string(&api.identity().await.err().unwrap()).unwrap();
    assert!(error.contains("unauthorized"));
    assert!(!error.contains("test-token"));
}

#[tokio::test]
async fn server_access_and_response_validation() {
    let mut api = mock(vec![("/guilds/1",403,json!({}))]).await;
    assert_eq!(api.roles("1", &["2".into()], || true).await.err().unwrap().code, "forbidden");
    let mut api = mock(vec![("/guilds/1",200,json!({"id":"9","name":"Wrong","roles":[]}))]).await;
    assert_eq!(api.roles("1", &[], || true).await.err().unwrap().code, "response");
}

#[tokio::test]
async fn invalid_input_is_rejected_before_network_access() {
    let mut api = BotApi::new("test-token-not-a-real-secret").unwrap();
    for guild in ["", "1/members/2", "18446744073709551616"] {
        assert_eq!(api.roles(guild, &[], || true).await.err().unwrap().code, "input");
    }
    assert_eq!(api.roles("1", &["../../users/@me".into()], || true).await.err().unwrap().code, "input");
    assert_eq!(api.roles("1", &vec!["2".into();201], || true).await.err().unwrap().code, "input");
    assert_eq!(api.roles("1", &["2".into()], || false).await.err().unwrap().code, "cancelled");
}
