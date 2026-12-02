use laravel::testing::prelude::*;
use serde::Deserialize;
use serde_json::Value;

fn ada() -> Value {
    json!({ "id": 1, "name": "Ada Example", "email": "ada@example.test" })
}

#[derive(Deserialize)]
struct Book {
    id: u64,
    year: u64,
}

#[laravel::test]
async fn health_check_responds(app: Application) {
    app.get("/up").await.assert_ok();
}

#[laravel::test]
async fn home_renders_with_the_shared_user(app: Application) {
    app.get("/")
        .await
        .assert_inertia()
        .component("Home")
        .equals("auth.user", ada())
        .has("errors")
        .missing("books");
}

#[laravel::test]
async fn about_renders_with_the_shared_user(app: Application) {
    app.get("/about")
        .await
        .assert_inertia()
        .component("About")
        .equals("auth.user", ada())
        .has("errors")
        .missing("books");
}

#[laravel::test]
async fn me_renders_with_the_shared_user(app: Application) {
    app.get("/me")
        .await
        .assert_inertia()
        .component("Me")
        .equals("auth.user", ada())
        .has("errors")
        .missing("books");
}

#[laravel::test]
async fn contact_renders_with_the_shared_user(app: Application) {
    app.get("/contact")
        .await
        .assert_inertia()
        .component("Contact")
        .equals("auth.user", ada())
        .has("errors")
        .missing("books");
}

#[laravel::test]
async fn demo_renders_with_the_shared_user(app: Application) {
    app.get("/demo")
        .await
        .assert_inertia()
        .component("Demo")
        .equals("auth.user", ada())
        .has("errors");
}

#[laravel::test]
async fn books_lists_every_book_in_year_order_and_defers_the_stats(app: Application) {
    let page = app.get("/books").await.assert_inertia();

    page.component("Books")
        .equals("auth.user", ada())
        .has_count("books", 20)
        .missing("stats")
        .deferred("default", &["stats"])
        .first("books", |book| {
            book.equals("id", 8)
                .equals("title", "Foundation")
                .equals("author", "Isaac Asimov")
                .equals("year", 1951)
        })
        .satisfies("books", |books: Vec<Book>| {
            books.windows(2).all(|pair| (pair[0].year, pair[0].id) < (pair[1].year, pair[1].id))
        });
}

#[laravel::test]
async fn books_stats_load_as_a_deferred_prop(app: Application) {
    let page = app.get("/books").await.assert_inertia();

    page.load_deferred_props()
        .await
        .equals("stats.total", 20)
        .equals("stats.earliest", 1951)
        .equals("stats.latest", 2015);
}

#[laravel::test]
async fn books_partial_reloads_return_only_what_was_asked_for(app: Application) {
    let page = app.get("/books").await.assert_inertia();

    page.reload_only(&["books"]).await.has_count("books", 20).missing("stats");

    page.reload_only(&["stats"]).await.has("stats").missing("books");
}

#[laravel::test]
async fn contact_rejects_invalid_input_and_shows_the_errors(app: Application) {
    app.post("/contact")
        .from("/contact")
        .form([("name", ""), ("email", "not-an-email"), ("message", "short")])
        .await
        .assert_redirect_back_with_errors(&["name", "email", "message"]);

    app.post("/contact")
        .from("/contact")
        .form([("name", ""), ("email", "not-an-email"), ("message", "short")])
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Contact")
        .has("errors.name")
        .has("errors.email")
        .has("errors.message")
        .missing_flash("message");
}

#[laravel::test]
async fn contact_rejects_a_name_over_one_hundred_characters(app: Application) {
    let name = "a".repeat(101);

    app.post("/contact")
        .from("/contact")
        .form([("name", name.as_str()), ("email", "ada@example.test"), ("message", "A long enough message")])
        .await
        .assert_redirect_back_with_errors(&["name"]);
}

#[laravel::test]
async fn contact_redirects_back_and_flashes_a_message(app: Application) {
    app.post("/contact")
        .from("/contact")
        .form([("name", "Ada"), ("email", "ada@example.test"), ("message", "A long enough message")])
        .await
        .assert_redirect_back_without_errors();

    app.post("/contact")
        .from("/contact")
        .form([("name", "Ada"), ("email", "ada@example.test"), ("message", "A long enough message")])
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Contact")
        .flash("message", "Thanks, your message was sent.");
}

#[laravel::test]
async fn flash_redirects_back_and_flashes_a_message(app: Application) {
    app.post("/flash").from("/about").await.assert_redirect_back_without_errors();

    app.post("/flash")
        .from("/about")
        .follow_redirects()
        .await
        .assert_inertia()
        .component("About")
        .has_flash("message");
}

#[laravel::test]
async fn an_unknown_url_renders_the_error_page_with_the_shared_user(app: Application) {
    app.get("/nope")
        .await
        .assert_not_found()
        .assert_inertia()
        .component("Error")
        .equals("error.status", 404)
        .equals("error.message", "Not Found")
        .equals("auth.user", ada());
}
