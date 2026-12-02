use laravel::prelude::*;

use crate::http::handlers::{books, contact, flash};

pub fn routes(route: &mut Router) {
    route.inertia("/", "Home");
    route.inertia("/about", "About");
    route.inertia("/me", "Me");

    route.inertia("/contact", "Contact");
    route.post("/contact", contact::store);

    route.post("/flash", flash::store);

    route.get("/books", books::index);

    route.inertia("/demo", "Demo");

    route.fallback(async || laravel::abort(404));
}
