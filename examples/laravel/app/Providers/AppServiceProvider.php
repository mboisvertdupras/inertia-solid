<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    private const ERROR_PAGE_STATUSES = [403, 404];

    private const ERROR_PAGE_STATUSES_WITHOUT_DEBUG = [500, 503];

    public function boot(): void
    {
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            if ($response->request->expectsJson()) {
                return null;
            }

            $status = $response->statusCode();

            $renders = in_array($status, self::ERROR_PAGE_STATUSES, true)
                || (in_array($status, self::ERROR_PAGE_STATUSES_WITHOUT_DEBUG, true) && ! config('app.debug'));

            if (! $renders) {
                return null;
            }

            return $response->render('Error', [
                'error' => ['status' => $status, 'message' => Response::$statusTexts[$status]],
            ])->withSharedData();
        });
    }
}
