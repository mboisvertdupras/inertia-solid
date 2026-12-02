<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Statuses rendered as the Inertia `Error` page. Server failures keep Laravel's debug page while debugging.
     */
    private const ALWAYS = [403, 404];

    private const UNLESS_DEBUG = [500, 503];

    public function boot(): void
    {
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            $status = $response->statusCode();

            $renders = in_array($status, self::ALWAYS, true)
                || (in_array($status, self::UNLESS_DEBUG, true) && ! config('app.debug'));

            if (! $renders) {
                return null;
            }

            return $response->render('Error', [
                'error' => ['status' => $status, 'message' => Response::$statusTexts[$status]],
            ])->withSharedData();
        });
    }
}
