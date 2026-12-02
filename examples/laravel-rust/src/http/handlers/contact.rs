use laravel::inertia;
use laravel::prelude::*;

#[laravel::input]
#[validate(anyone)]
pub struct ContactMessage {
    #[validate(required, max_length(100))]
    pub name: String,
    #[validate(required, email)]
    pub email: String,
    #[validate(required, min_length(10))]
    pub message: String,
}

pub async fn store(Valid(_message): Valid<ContactMessage>) -> laravel::Result<Redirect> {
    inertia::flash("message", "Thanks, your message was sent.")?;

    Ok(Redirect::back())
}
