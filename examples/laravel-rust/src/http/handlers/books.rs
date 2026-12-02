use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

#[derive(Serialize, db::FromRow)]
struct Book {
    id: i64,
    title: String,
    author: String,
    year: i64,
}

#[derive(Serialize, db::FromRow)]
struct Stats {
    total: i64,
    earliest: i64,
    latest: i64,
}

pub async fn index() -> laravel::Result<Page> {
    let books = db::query!("SELECT id, title, author, year FROM books ORDER BY year, id")
        .select_as::<Book>()
        .await?;

    Ok(inertia::render(
        "Books",
        props! {
            books,
            stats => inertia::defer(async || {
                db::query!("SELECT count(*) AS total, min(year) AS earliest, max(year) AS latest FROM books")
                    .select_one_as::<Stats>()
                    .await?
                    .or_abort(500)
            }),
        },
    ))
}
