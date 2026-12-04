$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech

$baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$audioDir = Join-Path $baseDir "demo_audio"
if (-not (Test-Path $audioDir)) {
    New-Item -ItemType Directory -Path $audioDir | Out-Null
}

$scripts = @(
    "Bienvenue dans la démonstration complète de l'interface UniSmart. Nous commençons par la page d'accueil publique, qui présente les six modules métier et un aperçu en direct du Smart Academic Advisor.",
    "Sur la page de connexion, l'utilisateur s'authentifie de façon sécurisée avec JWT et contrôle d'accès par rôle. Des boutons de démonstration permettent de tester immédiatement chacun des quatre profils.",
    "Voici d'abord l'espace Administrateur. Il offre une vue consolidée des effectifs depuis MySQL, un graphique Donut SVG de répartition des risques académiques, ainsi que la gestion rapide des comptes utilisateurs.",
    "Depuis le module Gestion Académique, l'administrateur et les enseignants gèrent les étudiants, les inscriptions, les enseignants, les notes pondérées, les absences et les emplois du temps avec filtrage et pagination.",
    "La Console SOA regroupe nos outils d'architecture : un simulateur interactif comparant RMI, CORBA, SOAP et REST avec trace d'exécution, ainsi que la validation XSD et les requêtes XPath sur nos documents XML.",
    "Connectons-nous maintenant en tant que Responsable Administratif. Son tableau de bord suit en temps réel les demandes en attente, en cours ou traitées, et les rendez-vous du guichet scolarité.",
    "Dans le module Demandes Administratives, le responsable filtre et traite chaque démarche avec commentaire, et l'étudiant peut télécharger ou imprimer son attestation officielle en PDF.",
    "Voici l'espace Enseignant, donnant un accès direct à la saisie des notes et absences, aux disponibilités, aux alertes académiques et à l'AI Exam Generator.",
    "Le module Smart Academic Advisor applique cinq règles métier explicables pour détecter automatiquement les étudiants en difficulté, afficher les matières critiques et permettre de résoudre les alertes.",
    "Avec l'AI Exam Generator, l'enseignant importe un cours PDF, laisse l'outil générer QCM, vrai ou faux, réponses courtes et exercices, puis ajuste librement chaque question avant de publier le quiz.",
    "Passons maintenant à l'espace Étudiant. Omar visualise sa moyenne générale avec mention, ses absences, ses alertes personnalisées, son emploi du temps et peut imprimer son relevé de notes officiel.",
    "L'étudiant accède aux quiz publiés dans l'AI Exam Generator, répond aux questions en ligne et obtient immédiatement son score sur vingt, la correction détaillée et des recommandations de révision.",
    "Le module Student Tutoring System permet de rechercher des étudiants tuteurs certifiés par matière, d'envoyer une demande d'accompagnement et d'évaluer les séances par étoiles.",
    "Dans le module Rendez-vous, les enseignants et responsables publient leurs créneaux de disponibilité, et les étudiants réservent en ligne avec blocage automatique des doubles réservations.",
    "Enfin, le module Salles et Calendrier affiche les salles, laboratoires et amphithéâtres avec leurs équipements, ainsi que le calendrier des réservations protégé contre tout conflit horaire. Merci d'avoir suivi cette démonstration."
)

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $frVoice = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like "fr*" } | Select-Object -First 1
    if ($frVoice) {
        $synth.SelectVoice($frVoice.VoiceInfo.Name)
    }
    $synth.Rate = 0

    for ($i = 0; $i -lt $scripts.Count; $i++) {
        $num = ($i + 1).ToString("00")
        $outWav = Join-Path $audioDir "demo_$num.wav"
        $synth.SetOutputToWaveFile($outWav)
        $synth.Speak($scripts[$i])
        $synth.SetOutputToNull()
        Write-Host "Audio démo généré : $outWav" -ForegroundColor Green
    }
}
finally {
    $synth.Dispose()
}
