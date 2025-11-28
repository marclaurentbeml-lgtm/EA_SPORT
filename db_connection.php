<?php
// Activation de l'affichage des erreurs
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Configuration de la base de données PostgreSQL
$host = 'localhost';
$port = '5432';
$dbname = 'EA_SPORT';
$username = 'postgres';
$password = '1234';

// Fonction pour logger les erreurs
function logError($message) {
    $logFile = __DIR__ . '/error.log';
    $timestamp = date('Y-m-d H:i:s');
    file_put_contents($logFile, "[$timestamp] $message\n", FILE_APPEND);
}

try {
    // Connexion à la base de données
    $dsn = "pgsql:host=$host;port=$port;dbname=$dbname";
    $pdo = new PDO($dsn, $username, $password);
    
    // Configuration pour afficher les erreurs
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    // Récupérer les données de la requête
    $data = json_decode(file_get_contents('php://input'), true);
    $action = $_GET['action'] ?? '';

    // Gestion de l'inscription
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'register') {
        // Afficher les données reçues pour le débogage
        logError("Données reçues: " . print_r($data, true));
        
        // Vérifier si l'email existe déjà
        $stmt = $pdo->prepare("SELECT id_client FROM Client WHERE email = ?");
        $stmt->execute([$data['email']]);
        
        if ($stmt->rowCount() > 0) {
            http_response_code(409);
            echo json_encode(['message' => 'Cet email est déjà utilisé']);
            exit;
        }
        
        // Récupérer les données du formulaire
        $nom = $data['nom'] ?? '';
        $prenom = $data['prenom'] ?? '';
        $telephone = $data['telephone'] ?? '';
        $email = $data['email'];
        $ville = $data['ville'] ?? '';
        $quartier = $data['quartier'] ?? '';
        
        // Hacher le mot de passe
        $hashedPassword = password_hash($data['mot_de_passe'], PASSWORD_DEFAULT);
        
        // Préparer et exécuter l'insertion
        $sql = "INSERT INTO Client (nom, prenom, telephone, email, mot_de_passe, ville, quartier) VALUES (?, ?, ?, ?, ?, ?, ?)";
        $params = [
            $nom,
            $prenom,
            $telephone,
            $email,
            $hashedPassword,
            $ville,
            $quartier
        ];
        
        logError("Requête SQL: $sql");
        logError("Paramètres: " . print_r($params, true));
        
        $stmt = $pdo->prepare($sql);
        $result = $stmt->execute($params);
        
        if ($result) {
            logError("Utilisateur inséré avec succès");
            $lastId = $pdo->lastInsertId();
            logError("ID du nouvel utilisateur: $lastId");
        } else {
            $errorInfo = $stmt->errorInfo();
            logError("Erreur d'insertion: " . print_r($errorInfo, true));
        }
        
        // Récupérer les données de l'utilisateur inséré
        $stmt = $pdo->prepare("SELECT id_client, nom, prenom, email, telephone, ville, quartier FROM Client WHERE id_client = ?");
        $stmt->execute([$lastId]);
        $user = $stmt->fetch();
        $user['name'] = trim($user['prenom'] . ' ' . $user['nom']);
        
        // Préparer la réponse
        $response = [
            'message' => 'Inscription réussie',
            'user' => $user
        ];
        
        echo json_encode($response);
        exit;
    }
    
    // Gestion de la connexion
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'login') {
        $data = json_decode(file_get_contents('php://input'), true);
        
        // Récupérer l'utilisateur par email
        $stmt = $pdo->prepare("
            SELECT id_client, prenom, nom, email, numero, ville, quartier, mot_de_passe 
            FROM Client 
            WHERE email = ?
        ");
        $stmt->execute([$data['email']]);
        $user = $stmt->fetch();
        
        // Vérifier le mot de passe
        if ($user && password_verify($data['mot_de_passe'], $user['mot_de_passe'])) {
            // Ne pas renvoyer le mot de passe dans la réponse
            unset($user['mot_de_passe']);
            
            // Renvoyer les champs exacts du formulaire
            echo json_encode([
                'id_client' => $user['id_client'],
                'nom' => $user['nom'],
                'prenom' => $user['prenom'],
                'email' => $user['email'],
                'numero' => $user['numero'],
                'ville' => $user['ville'],
                'quartier' => $user['quartier']
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['message' => 'Email ou mot de passe incorrect']);
        }
        exit;
    }
    
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'message' => 'Erreur de connexion à la base de données',
        'error' => $e->getMessage()
    ]);
    exit;
}
?>
