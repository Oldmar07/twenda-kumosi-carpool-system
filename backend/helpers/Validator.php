<?php
/**
 * TWENDA KUMOSI - Validador
 * helpers/Validator.php
 */

class Validator
{
    private array $errors = [];
    private array $data   = [];

    public function __construct(array $data)
    {
        $this->data = $data;
    }

    /** Cria instância com dados do request JSON */
    public static function make(array $data, array $rules): self
    {
        $v = new self($data);
        foreach ($rules as $field => $ruleStr) {
            $rules_list = explode('|', $ruleStr);
            foreach ($rules_list as $rule) {
                $v->applyRule($field, $rule, $data[$field] ?? null);
            }
        }
        return $v;
    }

    private function applyRule(string $field, string $rule, mixed $value): void
    {
        [$ruleName, $param] = array_pad(explode(':', $rule, 2), 2, null);

        match ($ruleName) {
            'required'  => $this->checkRequired($field, $value),
            'email'     => $this->checkEmail($field, $value),
            'min'       => $this->checkMin($field, $value, (int)$param),
            'max'       => $this->checkMax($field, $value, (int)$param),
            'numeric'   => $this->checkNumeric($field, $value),
            'integer'   => $this->checkInteger($field, $value),
            'in'        => $this->checkIn($field, $value, explode(',', $param ?? '')),
            'date'      => $this->checkDate($field, $value),
            'time'      => $this->checkTime($field, $value),
            'url'       => $this->checkUrl($field, $value),
            'min_val'   => $this->checkMinVal($field, $value, (float)$param),
            'max_val'   => $this->checkMaxVal($field, $value, (float)$param),
            'confirmed' => $this->checkConfirmed($field, $value),
            'phone'     => $this->checkPhone($field, $value),
            'no_temp_email' => $this->checkNoTempEmail($field, $value),
            default     => null,
        };
    }

    public function fails(): bool { return !empty($this->errors); }
    public function errors(): array { return $this->errors; }

    private function addError(string $field, string $msg): void
    {
        if (!isset($this->errors[$field])) {
            $this->errors[$field] = $msg;
        }
    }

    private function checkRequired(string $f, mixed $v): void
    {
        if ($v === null || $v === '' || (is_array($v) && empty($v))) {
            $this->addError($f, "O campo '$f' é obrigatório.");
        }
    }

    private function checkEmail(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) {
            $this->addError($f, "O campo '$f' deve ser um email válido.");
        }
    }

    private function checkMin(string $f, mixed $v, int $min): void
    {
        if ($v !== null && mb_strlen((string)$v) < $min) {
            $this->addError($f, "O campo '$f' deve ter pelo menos $min caracteres.");
        }
    }

    private function checkMax(string $f, mixed $v, int $max): void
    {
        if ($v !== null && mb_strlen((string)$v) > $max) {
            $this->addError($f, "O campo '$f' deve ter no máximo $max caracteres.");
        }
    }

    private function checkNumeric(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !is_numeric($v)) {
            $this->addError($f, "O campo '$f' deve ser numérico.");
        }
    }

    private function checkInteger(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !filter_var($v, FILTER_VALIDATE_INT)) {
            $this->addError($f, "O campo '$f' deve ser um número inteiro.");
        }
    }

    private function checkIn(string $f, mixed $v, array $options): void
    {
        if ($v !== null && $v !== '' && !in_array($v, $options, true)) {
            $this->addError($f, "O campo '$f' deve ser um dos valores: " . implode(', ', $options) . '.');
        }
    }

    private function checkDate(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '') {
            $d = DateTime::createFromFormat('Y-m-d', $v);
            if (!$d || $d->format('Y-m-d') !== $v) {
                $this->addError($f, "O campo '$f' deve ser uma data válida (AAAA-MM-DD).");
            }
        }
    }

    private function checkTime(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !preg_match('/^\d{2}:\d{2}(:\d{2})?$/', $v)) {
            $this->addError($f, "O campo '$f' deve ser um horário válido (HH:MM).");
        }
    }

    private function checkUrl(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !filter_var($v, FILTER_VALIDATE_URL)) {
            $this->addError($f, "O campo '$f' deve ser uma URL válida.");
        }
    }

    private function checkMinVal(string $f, mixed $v, float $min): void
    {
        if ($v !== null && $v !== '' && (float)$v < $min) {
            $this->addError($f, "O campo '$f' deve ser no mínimo $min.");
        }
    }

    private function checkMaxVal(string $f, mixed $v, float $max): void
    {
        if ($v !== null && $v !== '' && (float)$v > $max) {
            $this->addError($f, "O campo '$f' deve ser no máximo $max.");
        }
    }

    private function checkConfirmed(string $f, mixed $v): void
    {
        $confirm = $this->data[$f . '_confirmation'] ?? null;
        if ($v !== $confirm) {
            $this->addError($f, "O campo '$f' e sua confirmação não coincidem.");
        }
    }

    private function checkPhone(string $f, mixed $v): void
    {
        if ($v !== null && $v !== '' && !preg_match('/^\+?[0-9\s\-]{8,20}$/', $v)) {
            $this->addError($f, "O campo '$f' deve ser um número de telemóvel válido.");
        }
    }

    /**
     * Bloqueia domínios de email temporário conhecidos.
     */
    private function checkNoTempEmail(string $f, mixed $v): void
    {
        if ($v === null || $v === '') return;

        $blacklist = [
            'mailinator.com', 'guerrillamail.com', 'throwam.com', 'trashmail.com',
            'temp-mail.org', 'fakeinbox.com', 'yopmail.com', 'getnada.com',
            'dispostable.com', 'spamgourmet.com', 'maildrop.cc', 'mailnull.com',
            'tempmail.com', 'sharklasers.com', 'guerrillamailblock.com',
        ];

        $domain = strtolower(substr(strrchr($v, '@'), 1));
        if (in_array($domain, $blacklist, true)) {
            $this->addError($f, "Emails temporários não são permitidos.");
        }
    }
}
