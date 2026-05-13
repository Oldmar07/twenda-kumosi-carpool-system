<?php
/**
 * TWENDA KUMOSI - Middleware de Idioma
 * middlewares/LanguageMiddleware.php
 */

require_once __DIR__ . '/../helpers/i18n.php';

class LanguageMiddleware
{
    public static function handle(): void
    {
        $cfg      = require __DIR__ . '/../config/app.php';
        $supported = $cfg['languages'];
        $default   = $cfg['default_language'];

        // Verifica header X-Language, depois Accept-Language
        $lang = $_SERVER['HTTP_X_LANGUAGE']
             ?? substr($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '', 0, 2)
             ?: $default;

        $locale = in_array($lang, $supported, true) ? $lang : $default;

        loadLang($locale);
        $GLOBALS['locale'] = $locale;
    }
}
