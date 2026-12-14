<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$configFile = __DIR__ . '/lead-config.php';
if (!file_exists($configFile)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Config missing']);
    exit;
}
$config = require $configFile;

$data = $_POST;
if (empty($data)) {
    $raw = file_get_contents('php://input');
    $json = json_decode($raw, true);
    if (is_array($json)) {
        $data = $json;
    }
}

// Honeypot check
if (!empty($data['website_hp'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$lines = ["📩 Новая заявка с сайта be-brand-spb.ru"];
$labels = [
    'name' => 'Имя',
    'phone' => 'Телефон',
    'email' => 'Email',
    'direction' => 'Направление',
    'meeting_format' => 'Формат',
    'task' => 'Задача',
    'message' => 'Сообщение',
    'brand' => 'Бренд',
    'source' => 'Источник',
];

foreach ($data as $key => $val) {
    if ($key === 'website_hp' || $val === '' || $val === null) continue;
    $label = $labels[$key] ?? $key;
    $clean = trim(strip_tags((string)$val));
    if ($clean !== '') {
        $lines[] = "{$label}: {$clean}";
    }
}

if (count($lines) <= 1) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Empty form']);
    exit;
}

$text = implode("\n", $lines);
$sentAny = false;

function postJson($url, $payload, $headers = []) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload, JSON_UNESCAPED_UNICODE));
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    $allHeaders = array_merge(['Content-Type: application/json'], $headers);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $allHeaders);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return $code >= 200 && $code < 300;
}

// 1. Telegram
if (!empty($config['telegram_token']) && !empty($config['telegram_chat_id'])) {
    $tgUrl = "https://api.telegram.org/bot{$config['telegram_token']}/sendMessage";
    $tgPayload = [
        'chat_id' => $config['telegram_chat_id'],
        'text' => $text,
    ];
    if (!empty($config['telegram_thread_id'])) {
        $tgPayload['message_thread_id'] = (int)$config['telegram_thread_id'];
    }
    if (postJson($tgUrl, $tgPayload)) {
        $sentAny = true;
    }
}

// 2. MAX
if (!empty($config['max_token']) && !empty($config['max_chat_id'])) {
    $maxUrl = "https://platform-api.max.ru/messages?chat_id=" . urlencode($config['max_chat_id']);
    $maxPayload = ['text' => $text];
    if (postJson($maxUrl, $maxPayload, ["Authorization: {$config['max_token']}"])) {
        $sentAny = true;
    }
}

if ($sentAny) {
    echo json_encode(['ok' => true]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Delivery failed']);
}
