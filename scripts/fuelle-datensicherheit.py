# -*- coding: utf-8 -*-
"""Füllt die Datensicherheits-Vorlage der Play Console aus.

Grundlage ist, was die App wirklich tut:
  - Ohne Konto verlässt nichts das Gerät (Gastmodus).
  - Mit Konto: E-Mail (Anmeldung), selbst gewählter Benutzername,
    Spielstände. Alles bei Supabase, dem Auftragsverarbeiter.
  - Wir selbst: kein Tracking, keine Analyse-Dienste.
  - Werbung (seit 03.12.2026 mit Banner): Das Google-Mobile-Ads-SDK
    (AdMob) erhebt in der Android-App Werbe-ID, IP/ungefähren Standort,
    App-Interaktionen und Diagnosedaten und gibt sie an Google weiter --
    für alle Nutzer, denn der Banner kommt ohne Zutun. Google ist dabei
    eigenständig Verantwortlicher, also zählt das als "geteilt".
"""
import csv, sys

QUELLE = sys.argv[1]
ZIEL = sys.argv[2]
LOESCH_URL = 'https://te-mini-games.pages.dev/konto-loeschen'

# Die Datenarten, die wir erheben.
#
# PSL_NAME ist dabei die eine Ermessensfrage: Die App fragt nie nach einem
# echten Namen, und der Trigger in 001 liest nur `display_name`, das Google
# gar nicht setzt -- angezeigt wird also "Spieler". Bei der Anmeldung mit
# Google schickt Google den Namen aber mit, und Supabase legt ihn in
# auth.users.raw_user_meta_data ab. Erhoben ist er damit, auch wenn ihn
# niemand sieht. Zu viel anzugeben ist kein Verstoss, zu wenig schon.
KONTO = ['PSL_APP_FUNCTIONALITY', 'PSL_ACCOUNT_MANAGEMENT']
WERBUNG = ['PSL_ADVERTISING', 'PSL_ANALYTICS', 'PSL_FRAUD_PREVENTION_SECURITY']

# Je Datenart: wofür erhoben, wofür geteilt, und ob Pflicht.
#   Konto-Daten: nur erhoben (Supabase ist Auftragsverarbeiter), freiwillig.
#   AdMob-Daten: erhoben und an Google geteilt, Pflicht -- der Banner lädt
#   für jeden, auch ohne Einwilligung (dann nicht personalisiert).
ERHOBEN = {
    'PSL_NAME':             {'zwecke': KONTO, 'geteilt': [], 'pflicht': False},
    'PSL_EMAIL':            {'zwecke': KONTO, 'geteilt': [], 'pflicht': False},
    'PSL_USER_ACCOUNT':     {'zwecke': KONTO, 'geteilt': [], 'pflicht': False},
    'PSL_USER_INTERACTION': {'zwecke': ['PSL_APP_FUNCTIONALITY'] + WERBUNG,
                             'geteilt': WERBUNG, 'pflicht': True},
    'PSL_DEVICE_ID':        {'zwecke': WERBUNG, 'geteilt': WERBUNG, 'pflicht': True},
    'PSL_APPROX_LOCATION':  {'zwecke': WERBUNG, 'geteilt': WERBUNG, 'pflicht': True},
    'PSL_CRASH_LOGS':       {'zwecke': WERBUNG, 'geteilt': WERBUNG, 'pflicht': True},
    'PSL_PERFORMANCE_DIAGNOSTICS': {'zwecke': WERBUNG, 'geteilt': WERBUNG, 'pflicht': True},
}

# Die Auswahlfelder, in denen die Datenarten angekreuzt werden.
DATENART_FRAGEN = {
    'PSL_DATA_TYPES_PERSONAL', 'PSL_DATA_TYPES_FINANCIAL', 'PSL_DATA_TYPES_LOCATION',
    'PSL_DATA_TYPES_SEARCH_AND_BROWSING', 'PSL_DATA_TYPES_EMAIL_AND_TEXT',
    'PSL_DATA_TYPES_PHOTOS_AND_VIDEOS', 'PSL_DATA_TYPES_AUDIO',
    'PSL_DATA_TYPES_HEALTH_AND_FITNESS', 'PSL_DATA_TYPES_CONTACTS',
    'PSL_DATA_TYPES_CALENDAR', 'PSL_DATA_TYPES_APP_PERFORMANCE',
    'PSL_DATA_TYPES_FILES_AND_DOCS', 'PSL_DATA_TYPES_APP_ACTIVITY',
    'PSL_DATA_TYPES_IDENTIFIERS',
}

# Einzelantworten ohne Datenart-Bezug.
EINFACH = {
    ('PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA', ''): 'TRUE',
    ('PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT', ''): 'TRUE',

    # Anmeldung: E-Mail mit Passwort, dazu "Mit Google anmelden".
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_USER_ID_PASSWORD'): 'TRUE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_USER_ID_OTHER_AUTH'): 'FALSE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_USER_ID_PASSWORD_OTHER_AUTH'): 'FALSE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_OAUTH'): 'TRUE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_OTHER'): 'FALSE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_NONE'): 'FALSE',

    ('PSL_ACCOUNT_DELETION_URL', ''): LOESCH_URL,

    ('PSL_SUPPORT_DATA_DELETION_BY_USER', 'DATA_DELETION_YES'): 'TRUE',
    ('PSL_SUPPORT_DATA_DELETION_BY_USER', 'DATA_DELETION_NO'): 'FALSE',
    ('PSL_SUPPORT_DATA_DELETION_BY_USER', 'DATA_DELETION_NO_AUTO_DELETED'): 'FALSE',
    ('PSL_DATA_DELETION_URL', ''): LOESCH_URL,

    # Ebenfalls leer: PSL_INDEPENDENTLY_VALIDATED (unabhaengige
    # Sicherheitspruefung nach MASA). Ein "nein" sagt dort nichts, was
    # Google nicht ohnehin annimmt, und die Frage ist OPTIONAL -- eine
    # Zelle weniger, an der ein Import scheitern kann.
    #
    # PSL_HAS_OUTSIDE_APP_ACCOUNTS und die davon abhaengige Frage nach der
    # Art dieser Konten bleiben leer. Inhaltlich waere "ja" richtig -- mit
    # "Mit Google anmelden" kommt man mit einem Konto herein, das es schon
    # gibt. Die Play Console laesst die Frage hier aber nicht beantworten,
    # und ein Wert, den das Formular nicht annimmt, laesst den ganzen
    # Import scheitern. Beide Fragen sind OPTIONAL, leer ist zulaessig.
}


def wert(frage, antwort):
    """Gibt den Wert für eine Zeile zurück -- oder None für 'leer lassen'."""
    if (frage, antwort) in EINFACH:
        return EINFACH[(frage, antwort)]

    # Ankreuzfelder der Datenarten: was in ERHOBEN steht TRUE, der Rest ausdrücklich FALSE.
    if frage in DATENART_FRAGEN:
        return 'TRUE' if antwort in ERHOBEN else 'FALSE'

    if frage.startswith('PSL_DATA_USAGE_RESPONSES:'):
        _, art, unterfrage = frage.split(':', 2)
        # Datenarten, die wir nicht erheben, werden gar nicht erst gefragt.
        if art not in ERHOBEN:
            return None
        eintrag = ERHOBEN[art]
        if unterfrage == 'PSL_DATA_USAGE_COLLECTION_AND_SHARING':
            # Erhoben immer. Geteilt nur, was an Google geht -- Supabase ist
            # Auftragsverarbeiter, das zählt bei Google nicht als Weitergabe.
            if antwort == 'PSL_DATA_USAGE_ONLY_COLLECTED':
                return 'TRUE'
            return 'TRUE' if eintrag['geteilt'] else 'FALSE'
        if unterfrage == 'PSL_DATA_USAGE_EPHEMERAL':
            # Nein -- die Daten werden gespeichert, nicht nur in der Sitzung.
            return 'FALSE'
        if unterfrage == 'DATA_USAGE_USER_CONTROL':
            gesucht = ('PSL_DATA_USAGE_USER_CONTROL_REQUIRED' if eintrag['pflicht']
                       else 'PSL_DATA_USAGE_USER_CONTROL_OPTIONAL')
            return 'TRUE' if antwort == gesucht else 'FALSE'
        if unterfrage == 'DATA_USAGE_COLLECTION_PURPOSE':
            return 'TRUE' if antwort in eintrag['zwecke'] else 'FALSE'
        if unterfrage == 'DATA_USAGE_SHARING_PURPOSE':
            return 'TRUE' if antwort in eintrag['geteilt'] else 'FALSE'
    return None


zeilen = list(csv.DictReader(open(QUELLE, encoding='utf-8')))
felder = list(zeilen[0].keys())
gesetzt = 0
for z in zeilen:
    w = wert(z['Question ID (machine readable)'], z['Response ID (machine readable)'])
    if w is not None:
        z['Response value'] = w
        gesetzt += 1

with open(ZIEL, 'w', encoding='utf-8', newline='') as f:
    s = csv.DictWriter(f, fieldnames=felder)
    s.writeheader()
    s.writerows(zeilen)

print(f'{gesetzt} von {len(zeilen)} Zellen gefüllt, {len(zeilen) - gesetzt} bewusst leer.')
print()
print('=== Alles, was auf TRUE steht ===')
for z in zeilen:
    if z['Response value'] and z['Response value'] != 'FALSE':
        q = z['Question ID (machine readable)'].replace('PSL_DATA_USAGE_RESPONSES:', '')
        print(f"  {q:58} {z['Response ID (machine readable)'] or z['Response value']}")
