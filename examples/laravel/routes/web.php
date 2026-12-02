<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'Home');
Route::inertia('/about', 'About');
Route::inertia('/me', 'Me');

Route::inertia('/contact', 'Contact');

Route::post('/contact', function (Request $request) {
    $request->validate([
        'name' => 'required|string|max:100',
        'email' => 'required|email',
        'message' => 'required|string|min:10',
    ]);

    Inertia::flash('message', 'Thanks, your message was sent.');

    return back();
});

Route::post('/flash', function () {
    Inertia::flash('message', 'Flashed from the server at '.now()->format('H:i:s'));

    return back();
});

Route::get('/books', fn () => Inertia::render('Books', [
    'books' => DB::table('books')->orderBy('year')->orderBy('id')->get(),
    'stats' => Inertia::defer(fn () => DB::table('books')
        ->selectRaw('count(*) as total, min(year) as earliest, max(year) as latest')
        ->first()),
]));
