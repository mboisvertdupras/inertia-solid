use laravel::inertia;
use laravel::prelude::*;
use laravel::time::Dates;

pub async fn store() -> laravel::Result<Redirect> {
    let time = laravel::now().format("%H:%M:%S");

    inertia::flash("message", format!("Flashed from the server at {time}"))?;

    Ok(Redirect::back())
}
