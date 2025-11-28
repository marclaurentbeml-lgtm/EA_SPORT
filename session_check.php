<?php
header('Content-Type: application/json');
session_start();

// Configuration de la base de données PostgreSQL
$host = 'localhost';
$port = '5432';
$dbname = 'EA_SPORT';
$username = 'postgres';
$password = '1234';

try {
    // Vérifier si l'utilisateur est connecté via la session
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Non authentifié']);
        exit;
    }

    // Connexion à la base de données
    $dsn = "pgsql:host=$host;port=$port;dbname=$dbname";
    $pdo = new PDO($dsn, $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Vérifier si l'utilisateur existe toujours
    $stmt = $pdo->prepare("SELECT id_client, email FROM Client WHERE id_client = ?");
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        session_destroy();
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Session expirée']);
        exit;
    }

    // Mettre à jour le timestamp de la session
    $_SESSION['last_activity'] = time();
    
    // Renvoyer les informations de l'utilisateur
    echo json_encode([
        'status' => 'success',
        'user' => [
            'id' => $user['id_client'],
            'email' => $user['email']
        ]
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Erreur de base de données',
        'error' => $e->getMessage()
    ]);
}
?>
