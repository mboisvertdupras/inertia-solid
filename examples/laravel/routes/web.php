<?php

use Illuminate\Http\Request;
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
