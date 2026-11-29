<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'Home');
Route::inertia('/about', 'About');
Route::inertia('/me', 'Me');

Route::post('/flash', function () {
    Inertia::flash('message', 'Flashed from the server at '.now()->format('H:i:s'));

    return back();
});
