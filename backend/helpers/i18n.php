<?php
/**
 * TWENDA KUMOSI - Internacionalização
 * helpers/i18n.php
 *
 * Carregado via function global __()
 */

$GLOBALS['_lang'] = [];
$GLOBALS['_locale'] = 'pt';

/**
 * Carrega as strings do idioma.
 */
function loadLang(string $locale = 'pt'): void
{
    $file = __DIR__ . "/../lang/$locale/messages.php";
    if (file_exists($file)) {
        $GLOBALS['_lang']   = require $file;
        $GLOBALS['_locale'] = $locale;
    }
}

/**
 * Traduz uma chave pontilhada.
 * Exemplo: __('auth.login_success')
 */
function __(string $key, array $replace = []): string
{
    $keys  = explode('.', $key);
    $value = $GLOBALS['_lang'];

    foreach ($keys as $k) {
        if (!is_array($value) || !array_key_exists($k, $value)) {
            return $key; // fallback: retorna a chave
        }
        $value = $value[$k];
    }

    if (!is_string($value)) return $key;

    foreach ($replace as $search => $rep) {
        $value = str_replace(':' . $search, $rep, $value);
    }

    return $value;
}
