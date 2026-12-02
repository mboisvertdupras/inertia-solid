use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }

    async fn share(&self, _request: &Request) -> laravel::Result<Props> {
        Ok(props! {
            auth => json!({ "user": { "id": 1, "name": "Ada Example", "email": "ada@example.test" } }),
        })
    }
}
