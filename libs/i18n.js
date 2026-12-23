/**
 * Scribd Download
 * Localization Library — auto-detects device language, falls back to English.
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 */

const I18n = {
    supported: ['en', 'tr', 'de', 'es', 'fr', 'it', 'pt', 'ru'],
    fallback: 'en',

    /**
     * Resolve UI language: stored preference > browser language list > English.
     * @param {string[]} navLangs e.g. navigator.languages
     * @param {string} [stored] user's saved preference (from chrome.storage)
     */
    resolve: function (navLangs, stored) {
        if (stored && this.supported.includes(stored)) return stored;
        for (const raw of (navLangs || [])) {
            const code = String(raw).slice(0, 2).toLowerCase();
            if (this.supported.includes(code)) return code;
        }
        return this.fallback;
    },

    /** Safe getter: I18n.t('tr', 'toast', 'success', 'title') */
    t: function (lang, section, key, subKey) {
        const dict = this[lang] || this[this.fallback];
        let node = dict && dict[section] && dict[section][key];
        if (node === undefined && dict !== this[this.fallback]) {
            node = this[this.fallback][section] && this[this.fallback][section][key];
        }
        if (node === undefined) return key;
        if (subKey !== undefined) return node[subKey] || node;
        return node;
    },

    langName: {
        en: 'English', tr: 'Türkçe', de: 'Deutsch', es: 'Español',
        fr: 'Français', it: 'Italiano', pt: 'Português', ru: 'Русский'
    },

    // ponytail v3.0.0: iki Scribd PDF motoru; eksik çeviri İngilizceye düşer.
    engineLabel: {
        en: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        tr: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        de: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        es: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        fr: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        it: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        pt: { default: 'Script PDF', legacy: 'Scribd Download for Web' },
        ru: { default: 'Script PDF', legacy: 'Scribd Download for Web' }
    },

    en: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Fast PDF downloads for Scribd",
            "status": "Ready",
            "step1": "Open a Scribd document or paste its link below.",
            "step2": "Click the green Download button, or press Download in this popup.",
            "step3": "The file is prepared and downloaded automatically.",
            "footer": "Developed by Tarık Eler",
            "language": "Language",
            "engine_label": "PDF engine",
            "engine_desc": "Both engines ask for the PDF filename before saving",
            "settings": "Extension settings",
            "enable": "Enable extension",
            "enable_desc": "Turn off to stop downloads",
            "auto_close": "Auto-close tab",
            "auto_close_desc": "Close tab when download finishes",
            "device_lang": "Device language",
            "link_download": "Download from link",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Download",
            "invalid_url": "Paste a valid Scribd document link.",
            "working": "Preparing download...",
            "started": "Download started!",
            "engine_rendering": "Rendering pages",
            "engine_assembling": "Building the PDF…",
            "engine_saving": "Downloading…",
            "engine_failed": "Download failed — try again",
            "engine_done": "Download started!",
            "disabled": "Extension is disabled in settings.",
            "downloading": "Downloading…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Download",
            "preparing": "Starting…",
            "working": "Preparing PDF…",
            "rendering": "Rendering pages",
            "assembling": "Building PDF…",
            "downloading": "Downloading…",
            "done": "Download started",
            "failed": "Failed — retry",
            "disabled": "Extension is off"
        },
        "pipeline": {
            "preparing": "Starting…",
            "step1": "Link received",
            "step2": "Preparing PDF",
            "step3": "Ready to download",
            "note": "Original pages hidden · fully automatic",
            "dl_title": "Download PDF",
            "dl_sub": "You can change the file name before downloading",
            "dl_action": "Download PDF",
            "cancel": "Cancel",
            "done": "Download started",
            "closing": "This tab will close automatically",
            "downloading": "Downloading…",
            "working": "Preparing download…",
            "rendering": "Rendersi",
            "failed": "Failed — retry",
            "err_link": "Could not connect. Please try again.",
            "err_pdf": "Could not get PDF link. Please try again.",
            "err_pdf2": "PDF link not found. Please refresh and try again.",
            "err_download": "Download failed: ",
            "err_unknown": "unknown error",
            "floating": "Back to automatic download",
            "minimize": "Drag or click to minimize"
        },
        "update": {
            "auto_update": "Auto-update",
            "auto_desc": "Check GitHub for new versions",
            "check": "Check for updates now",
            "available": "Update available",
            "uptodate": "Up to date",
            "download": "Update",
            "newver": "New version",
            "current": "Current version",
            "failed": "Check failed",
            "last": "Last check",
            "opening": "Opening release page...",
            "downloaded": "Installed automatically - reloading",
            "installing": "Installing automatically...",
            "install_failed": "Auto-install failed",
            "err_timeout": "Connection timeout — try again",
            "err_host": "Native updater unavailable",
            "err_network": "Could not reach GitHub — try again",
            "err_asset": "Release asset not found",
            "err_generic": "Unexpected error"
        },
        "toast": {
            "init": {
                "title": "Initializing",
                "desc": "Preparing link..."
            },
            "verify": {
                "title": "Verifying",
                "desc": "Waiting for robot check..."
            },
            "verify_done": {
                "title": "Verified",
                "desc": "Processing..."
            },
            "verify_manual": {
                "title": "Action Required",
                "desc": "Please check the box.",
                "help": "Manual verification needed."
            },
            "wait": {
                "title": "Waiting",
                "desc": "Queueing download..."
            },
            "redirect": {
                "title": "Redirecting",
                "desc": "Moving to file server..."
            },
            "analyzing": {
                "title": "Analyzing",
                "desc": "Scanning document..."
            },
            "validating": {
                "title": "Validating",
                "desc": "Checking file..."
            },
            "success": {
                "title": "Success!",
                "desc": "Document downloaded successfully!"
            },
            "error_detected": {
                "title": "Server Error",
                "desc": "The server could not process this file.",
                "help": "Try again later."
            },
            "error_damaged": {
                "title": "File Error",
                "desc": "File might be corrupted.",
                "help": "Try again."
            },
            "error_timeout": {
                "title": "Timeout",
                "desc": "Server did not respond.",
                "help": "Refresh and try again."
            },
            "wait_timeout": {
                "title": "Timeout",
                "desc": "File not ready.",
                "help": "Try again."
            }
        }
    },

    tr: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Scribd için hızlı PDF indirme",
            "status": "Hazır",
            "step1": "Scribd dökümanını açın veya bağlantısını aşağıya yapıştırın.",
            "step2": "Yeşil İndir butonuna tıklayın veya bu pencereden İndir'e basın.",
            "step3": "Dosya hazırlanır ve otomatik olarak indirilir.",
            "footer": "Geliştiren: Tarık Eler",
            "language": "Dil",
            "engine_label": "PDF motoru",
            "engine_desc": "Her iki motor da kaydetmeden önce PDF dosya adını sorar",
            "settings": "Eklenti ayarları",
            "enable": "Eklentiyi aç / kapat",
            "enable_desc": "Kapalıyken indirme yapılmaz",
            "auto_close": "Otomatik sayfa kapatma",
            "auto_close_desc": "İndirme bitince sekmeyi kapat",
            "device_lang": "Cihaz dili",
            "link_download": "Linkten indir",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "İndir",
            "invalid_url": "Geçerli bir Scribd döküman bağlantısı yapıştırın.",
            "working": "İndirme hazırlanıyor...",
            "started": "İndirme başladı!",
            "engine_rendering": "Sayfalar işleniyor",
            "engine_assembling": "PDF oluşturuluyor…",
            "engine_saving": "İndiriliyor…",
            "engine_failed": "İndirme başarısız — tekrar deneyin",
            "engine_done": "İndirme başladı!",
            "disabled": "Eklenti ayarlardan kapatılmış.",
            "downloading": "İndiriliyor…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "İndir",
            "preparing": "Başlatılıyor…",
            "working": "İndirme hazırlanıyor…",
            "rendering": "Sayfalar işleniyor",
            "assembling": "PDF oluşturuluyor…",
            "downloading": "İndiriliyor…",
            "done": "İndirme başladı",
            "failed": "Başarısız — tekrar dene",
            "disabled": "Eklenti kapalı"
        },
        "pipeline": {
            "preparing": "Başlatılıyor…",
            "step1": "Bağlantı alındı",
            "step2": "PDF hazırlanıyor",
            "step3": "İndirmeye hazır",
            "note": "Orijinal sayfalar gösterilmiyor · işlem otomatik",
            "dl_title": "PDF İndir",
            "dl_sub": "Dosya adını indirmeden önce değiştirebilirsiniz",
            "dl_action": "PDF İndir",
            "cancel": "İptal",
            "done": "İndirme başladı",
            "closing": "Bu sekme otomatik kapanacak",
            "downloading": "İndiriliyor…",
            "working": "İndirme hazırlanıyor…",
            "rendering": "Sayfalar işleniyor",
            "failed": "Başarısız — tekrar dene",
            "err_link": "Bağlantı kurulamadı. Lütfen tekrar deneyin.",
            "err_pdf": "PDF bağlantısı alınamadı. Lütfen tekrar deneyin.",
            "err_pdf2": "PDF bağlantısı bulunamadı. Lütfen sayfayı yenileyip tekrar deneyin.",
            "err_download": "İndirme başlatılamadı: ",
            "err_unknown": "bilinmeyen hata",
            "floating": "Otomatik indirmeye dön",
            "minimize": "Küçültmek için sürükle veya tıkla"
        },
        "update": {
            "auto_update": "Otomatik güncelleme",
            "auto_desc": "GitHub'dan yeni sürümleri kontrol et",
            "check": "Şimdi güncellemeleri kontrol et",
            "available": "Güncelleme var",
            "uptodate": "Güncel",
            "download": "Güncelle",
            "newver": "Yeni sürüm",
            "current": "Mevcut sürüm",
            "failed": "Kontrol başarısız",
            "last": "Son kontrol",
            "opening": "Yayın sayfası açılıyor...",
            "downloaded": "Otomatik kuruldu - yeniden yükleniyor",
            "installing": "Otomatik kuruluyor...",
            "install_failed": "Otomatik kurulum başarısız",
            "err_timeout": "Bağlantı zaman aşımı — tekrar deneyin",
            "err_host": "Yerel güncelleyici kullanılamıyor",
            "err_network": "GitHub'a ulaşılamadı — tekrar deneyin",
            "err_asset": "Sürüm dosyası bulunamadı",
            "err_generic": "Beklenmeyen hata"
        },
        "toast": {
            "init": {
                "title": "Başlatılıyor",
                "desc": "Bağlantı hazırlanıyor..."
            },
            "verify": {
                "title": "Doğrulanıyor",
                "desc": "Robot kontrolü bekleniyor..."
            },
            "verify_done": {
                "title": "Doğrulandı",
                "desc": "İşlem devam ediyor..."
            },
            "verify_manual": {
                "title": "Eylem Gerekli",
                "desc": "Lütfen kutucuğu işaretleyin.",
                "help": "Doğrulama otomatik geçilemedi."
            },
            "wait": {
                "title": "Bekleniyor",
                "desc": "İndirme sırası bekleniyor..."
            },
            "redirect": {
                "title": "Yönlendiriliyor",
                "desc": "Dosya sunucusuna gidiliyor..."
            },
            "analyzing": {
                "title": "Analiz Ediliyor",
                "desc": "Döküman taranıyor..."
            },
            "validating": {
                "title": "Kontrol Ediliyor",
                "desc": "Dosya doğrulanıyor..."
            },
            "success": {
                "title": "Başarılı!",
                "desc": "Döküman başarıyla indirildi!"
            },
            "error_detected": {
                "title": "Sunucu Hatası",
                "desc": "Sunucu bu dosyayı işleyemedi.",
                "help": "Sonra tekrar deneyin."
            },
            "error_damaged": {
                "title": "Dosya Hatası",
                "desc": "Dosya bozuk olabilir.",
                "help": "Tekrar deneyin."
            },
            "error_timeout": {
                "title": "Zaman Aşımı",
                "desc": "Sunucu yanıt vermedi.",
                "help": "Sayfayı yenileyip tekrar deneyin."
            },
            "wait_timeout": {
                "title": "Zaman Aşımı",
                "desc": "Dosya hazırlanmadı.",
                "help": "Tekrar deneyin."
            }
        }
    },

    de: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Schnelle PDF-Downloads für Scribd",
            "status": "Bereit",
            "step1": "Öffnen Sie das Scribd-Dokument, das Sie herunterladen möchten.",
            "step2": "Klicken Sie auf die grüne Schaltfläche „Herunterladen“ oder hier im Popup auf „Herunterladen“.",
            "step3": "Die Datei wird vorbereitet und automatisch heruntergeladen.",
            "footer": "Entwickelt von Tarık Eler",
            "language": "Sprache",
            "engine_label": "PDF-Engine",
            "engine_desc": "Beide Motore fragen vor dem Speichern nach dem PDF-Dateinamen",
            "settings": "Eklenti ayarları",
            "enable": "Erweiterung aktivieren",
            "enable_desc": "Aus = keine Downloads",
            "auto_close": "Tab automatisch schließen",
            "auto_close_desc": "Tab nach Download schließen",
            "device_lang": "Gerätesprache",
            "link_download": "Von Link herunterladen",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Herunterladen",
            "invalid_url": "Gültigen Scribd-Dokumentlink einfügen.",
            "working": "Download wird vorbereitet...",
            "started": "Download gestartet!",
            "engine_rendering": "Seiten werden gerendert",
            "engine_assembling": "PDF wird erstellt…",
            "engine_saving": "Wird heruntergeladen…",
            "engine_failed": "Download fehlgeschlagen — erneut versuchen",
            "engine_done": "Download gestartet!",
            "disabled": "Die Erweiterung ist in den Einstellungen deaktiviert.",
            "downloading": "Wird heruntergeladen…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Direkt herunterladen",
            "preparing": "Wird gestartet…",
            "working": "PDF wird vorbereitet…",
            "rendering": "Seiten werden gerendert",
            "assembling": "PDF wird erstellt…",
            "downloading": "Wird heruntergeladen…",
            "done": "Download gestartet",
            "failed": "Fehlgeschlagen — erneut versuchen",
            "disabled": "Erweiterung ist aus"
        },
        "pipeline": {
            "preparing": "Wird gestartet…",
            "step1": "Link erhalten",
            "step2": "PDF wird vorbereitet",
            "step3": "Bereit zum Download",
            "note": "Originalseiten verborgen · vollständig automatisch",
            "dl_title": "PDF herunterladen",
            "dl_sub": "Sie können den Dateinamen vor dem Download ändern",
            "dl_action": "PDF herunterladen",
            "cancel": "Abbrechen",
            "done": "Download gestartet",
            "closing": "Dieser Tab schließt sich automatisch",
            "downloading": "Wird heruntergeladen…",
            "working": "Download wird vorbereitet…",
            "rendering": "Wird gerendert",
            "failed": "Fehlgeschlagen — erneut versuchen",
            "err_link": "Verbindung fehlgeschlagen. Bitte erneut versuchen.",
            "err_pdf": "PDF-Link konnte nicht abgerufen werden. Bitte erneut versuchen.",
            "err_pdf2": "PDF-Link nicht gefunden. Bitte Seite aktualisieren und erneut versuchen.",
            "err_download": "Download fehlgeschlagen: ",
            "err_unknown": "unbekannter Fehler",
            "floating": "Zurück zum automatischen Download",
            "minimize": "Ziehen oder klicken zum Minimieren"
        },
        "update": {
            "auto_update": "Automatische Aktualisierung",
            "auto_desc": "Neue Versionen auf GitHub prüfen",
            "check": "Jetzt auf Updates prüfen",
            "available": "Update verfügbar",
            "uptodate": "Aktuell",
            "download": "Aktualisieren",
            "newver": "Neue Version",
            "current": "Aktuelle Version",
            "failed": "Prüfung fehlgeschlagen",
            "last": "Letzte Prüfung",
            "opening": "Release-Seite wird geöffnet...",
            "downloaded": "Update heruntergeladen - Installation abschließen",
            "installing": "Wird automatisch installiert...",
            "install_failed": "Automatische Installation fehlgeschlagen",
            "err_timeout": "Zeitüberschreitung — erneut versuchen",
            "err_host": "Natives Update-Programm nicht verfügbar",
            "err_network": "GitHub nicht erreichbar — erneut versuchen",
            "err_asset": "Release-Datei nicht gefunden",
            "err_generic": "Unerwarteter Fehler"
        },
        "toast": {
            "init": {
                "title": "Wird initialisiert",
                "desc": "Verbindung wird vorbereitet..."
            },
            "verify": {
                "title": "Überprüfung",
                "desc": "Warte auf Roboter-Check..."
            },
            "verify_done": {
                "title": "Überprüft",
                "desc": "Verarbeitung..."
            },
            "verify_manual": {
                "title": "Aktion erforderlich",
                "desc": "Bitte Aktivieren Sie die Checkbox.",
                "help": "Manuelle Bestätigung nötig."
            },
            "wait": {
                "title": "Warten",
                "desc": "Download wird eingeplant..."
            },
            "redirect": {
                "title": "Weiterleitung",
                "desc": "Zum Dateiserver..."
            },
            "analyzing": {
                "title": "Analyse",
                "desc": "Dokument wird gescannt..."
            },
            "validating": {
                "title": "Validierung",
                "desc": "Datei wird geprüft..."
            },
            "success": {
                "title": "Erfolg!",
                "desc": "Dokument erfolgreich heruntergeladen!"
            },
            "error_detected": {
                "title": "Serverfehler",
                "desc": "Der Server konnte die Datei nicht verarbeiten.",
                "help": "Später erneut versuchen."
            },
            "error_damaged": {
                "title": "Dateifehler",
                "desc": "Datei möglicherweise beschädigt.",
                "help": "Erneut versuchen."
            },
            "error_timeout": {
                "title": "Zeitüberschreitung",
                "desc": "Server antwortete nicht.",
                "help": "Seite neu laden und erneut versuchen."
            },
            "wait_timeout": {
                "title": "Zeitüberschreitung",
                "desc": "Datei nicht bereit.",
                "help": "Erneut versuchen."
            }
        }
    },

    es: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Descargas PDF rápidas para Scribd",
            "status": "Listo",
            "step1": "Abre el documento de Scribd que quieres descargar.",
            "step2": "Haz clic en el botón verde «Descargar» o pulsa «Descargar» en esta ventana.",
            "step3": "El archivo se prepara y se descarga automáticamente.",
            "footer": "Desarrollado por Tarık Eler",
            "language": "Idioma",
            "engine_label": "Motor PDF",
            "engine_desc": "Ambos motores preguntan el nombre del PDF antes de guardar",
            "settings": "Configuración de la extensión",
            "enable": "Activar extensión",
            "enable_desc": "Apagada = sin descargas",
            "auto_close": "Cerrar pestaña automáticamente",
            "auto_close_desc": "Cerrar al terminar la descarga",
            "device_lang": "Idioma del dispositivo",
            "link_download": "Descargar desde enlace",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Descargar",
            "invalid_url": "Pega un enlace válido de documento de Scribd.",
            "working": "Preparando descarga...",
            "started": "¡Descarga iniciada!",
            "engine_rendering": "Procesando páginas",
            "engine_assembling": "Creando el PDF…",
            "engine_saving": "Descargando…",
            "engine_failed": "Error de descarga — reinténtalo",
            "engine_done": "¡Descarga iniciada!",
            "disabled": "La extensión está desactivada en los ajustes.",
            "downloading": "Descargando…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Descarga directa",
            "preparing": "Iniciando…",
            "working": "Preparando PDF…",
            "rendering": "Procesando páginas",
            "assembling": "Creando PDF…",
            "downloading": "Descargando…",
            "done": "Descarga iniciada",
            "failed": "Error — reintentar",
            "disabled": "Extensión desactivada"
        },
        "pipeline": {
            "preparing": "Preparando PDF · espere por favor",
            "step1": "Enlace recibido",
            "step2": "Preparando PDF",
            "step3": "Listo para descargar",
            "note": "Páginas originales ocultas · totalmente automático",
            "dl_title": "Descargar PDF",
            "dl_sub": "Puedes cambiar el nombre del archivo antes de descargar",
            "dl_action": "Descargar PDF",
            "cancel": "Cancelar",
            "done": "Descarga iniciada",
            "closing": "Esta pestaña se cerrará automáticamente",
            "downloading": "Descargando…",
            "working": "Preparando descarga…",
            "rendering": "Renderizando",
            "failed": "Error — reintentar",
            "err_link": "No se pudo conectar. Inténtalo de nuevo.",
            "err_pdf": "No se pudo obtener el enlace del PDF. Inténtalo de nuevo.",
            "err_pdf2": "No se encontró el enlace del PDF. Actualiza la página e inténtalo de nuevo.",
            "err_download": "Descarga fallida: ",
            "err_unknown": "error desconocido",
            "floating": "Volver a la descarga automática",
            "minimize": "Arrastra o pulsa para minimizar"
        },
        "update": {
            "auto_update": "Actualización automática",
            "auto_desc": "Buscar nuevas versiones en GitHub",
            "check": "Comprobar actualizaciones ahora",
            "available": "Actualización disponible",
            "uptodate": "Al día",
            "download": "Actualizar",
            "newver": "Nueva versión",
            "current": "Versión actual",
            "failed": "Comprobación fallida",
            "last": "Última comprobación",
            "opening": "Abriendo página de lanzamiento...",
            "downloaded": "Actualización descargada - complétala para instalar",
            "installing": "Instalando automáticamente...",
            "install_failed": "Instalación automática fallida",
            "err_timeout": "Tiempo de espera agotado — reinténtalo",
            "err_host": "Actualizador nativo no disponible",
            "err_network": "No se pudo conectar con GitHub — reinténtalo",
            "err_asset": "Archivo de versión no encontrado",
            "err_generic": "Error inesperado"
        },
        "toast": {
            "init": {
                "title": "Iniciando",
                "desc": "Preparando enlace..."
            },
            "verify": {
                "title": "Verificando",
                "desc": "Esperando la comprobación..."
            },
            "verify_done": {
                "title": "Verificado",
                "desc": "Procesando..."
            },
            "verify_manual": {
                "title": "Acción requerida",
                "desc": "Marca la casilla.",
                "help": "Verificación manual necesaria."
            },
            "wait": {
                "title": "Esperando",
                "desc": "En cola de descarga..."
            },
            "redirect": {
                "title": "Redirigiendo",
                "desc": "Indo al servidor de archivos..."
            },
            "analyzing": {
                "title": "Analizando",
                "desc": "Escaneando documento..."
            },
            "validating": {
                "title": "Validando",
                "desc": "Comprobando archivo..."
            },
            "success": {
                "title": "¡Éxito!",
                "desc": "¡Documento descargado con éxito!"
            },
            "error_detected": {
                "title": "Error del servidor",
                "desc": "El servidor no pudo procesar el archivo.",
                "help": "Inténtalo más tarde."
            },
            "error_damaged": {
                "title": "Error de archivo",
                "desc": "El archivo puede estar dañado.",
                "help": "Inténtalo de nuevo."
            },
            "error_timeout": {
                "title": "Tiempo agotado",
                "desc": "El servidor no respondió.",
                "help": "Actualiza e inténtalo de nuevo."
            },
            "wait_timeout": {
                "title": "Tiempo agotado",
                "desc": "Archivo no listo.",
                "help": "Inténtalo de nuevo."
            }
        }
    },

    fr: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Téléchargements PDF rapides pour Scribd",
            "status": "Prêt",
            "step1": "Ouvrez le document Scribd à télécharger.",
            "step2": "Cliquez sur le bouton vert « Télécharger » ou sur « Télécharger » dans cette fenêtre.",
            "step3": "Le fichier est préparé puis téléchargé automatiquement.",
            "footer": "Développé par Tarık Eler",
            "language": "Langue",
            "engine_label": "Moteur PDF",
            "engine_desc": "Les deux moteurs demandent le nom du PDF avant enregistrement",
            "settings": "Paramètres de l'extension",
            "enable": "Activer l'extension",
            "enable_desc": "Désactivée = aucun téléchargement",
            "auto_close": "Fermer l’onglet automatiquement",
            "auto_close_desc": "Fermer après le téléchargement",
            "device_lang": "Langue de l'appareil",
            "link_download": "Télécharger depuis le lien",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Télécharger",
            "invalid_url": "Collez un lien de document Scribd valide.",
            "working": "Préparation du téléchargement...",
            "started": "Téléchargement démarré !",
            "engine_rendering": "Rendu des pages",
            "engine_assembling": "Création du PDF…",
            "engine_saving": "Téléchargement…",
            "engine_failed": "Échec du téléchargement — réessayez",
            "engine_done": "Téléchargement démarré !",
            "disabled": "L’extension est désactivée dans les paramètres.",
            "downloading": "Téléchargement…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Téléchargement direct",
            "preparing": "Démarrage…",
            "working": "Préparation du PDF…",
            "rendering": "Rendu des pages",
            "assembling": "Création du PDF…",
            "downloading": "Téléchargement…",
            "done": "Téléchargement démarré",
            "failed": "Échec — réessayer",
            "disabled": "Extension désactivée"
        },
        "pipeline": {
            "preparing": "Préparation du PDF · veuillez patienter",
            "step1": "Lien reçu",
            "step2": "Préparation du PDF",
            "step3": "Prêt à télécharger",
            "note": "Pages d’origine masquées · entièrement automatique",
            "dl_title": "Télécharger le PDF",
            "dl_sub": "Vous pouvez modifier le nom du fichier avant le téléchargement",
            "dl_action": "Télécharger le PDF",
            "cancel": "Annuler",
            "done": "Téléchargement démarré",
            "closing": "Cet onglet se fermera automatiquement",
            "downloading": "Téléchargement…",
            "working": "Préparation…",
            "rendering": "Rendu",
            "failed": "Échec — réessayer",
            "err_link": "Connexion impossible. Réessayez.",
            "err_pdf": "Lien PDF introuvable. Réessayez.",
            "err_pdf2": "Lien PDF non trouvé. Actualisez la page et réessayez.",
            "err_download": "Échec du téléchargement : ",
            "err_unknown": "erreur inconnue",
            "floating": "Revenir au téléchargement automatique",
            "minimize": "Glisser ou cliquer pour minimiser"
        },
        "update": {
            "auto_update": "Mise à jour automatique",
            "auto_desc": "Vérifier les nouvelles versions sur GitHub",
            "check": "Vérifier les mises à jour maintenant",
            "available": "Mise à jour disponible",
            "uptodate": "À jour",
            "download": "Mettre à jour",
            "newver": "Nouvelle version",
            "current": "Version actuelle",
            "failed": "Vérification échouée",
            "last": "Dernière vérification",
            "opening": "Ouverture de la page de version...",
            "downloaded": "Mise à jour téléchargée - terminez l’installation",
            "installing": "Installation automatique...",
            "install_failed": "Échec de l’installation automatique",
            "err_timeout": "Délai d’attente dépassé — réessayez",
            "err_host": "Programme de mise à jour natif indisponible",
            "err_network": "GitHub inaccessible — réessayez",
            "err_asset": "Fichier de version introuvable",
            "err_generic": "Erreur inattendue"
        },
        "toast": {
            "init": {
                "title": "Initialisation",
                "desc": "Préparation du lien..."
            },
            "verify": {
                "title": "Vérification",
                "desc": "En attente de la vérification..."
            },
            "verify_done": {
                "title": "Vérifié",
                "desc": "Traitement..."
            },
            "verify_manual": {
                "title": "Action requise",
                "desc": "Cochez la case.",
                "help": "Vérification manuelle nécessaire."
            },
            "wait": {
                "title": "Attente",
                "desc": "Mise en file de téléchargement..."
            },
            "redirect": {
                "title": "Redirection",
                "desc": "Vers le serveur de fichiers..."
            },
            "analyzing": {
                "title": "Analyse",
                "desc": "Scan du document..."
            },
            "validating": {
                "title": "Validation",
                "desc": "Vérification du fichier..."
            },
            "success": {
                "title": "Succès !",
                "desc": "Document téléchargé avec succès !"
            },
            "error_detected": {
                "title": "Erreur serveur",
                "desc": "Le serveur n'a pas pu traiter ce fichier.",
                "help": "Réessayez plus tard."
            },
            "error_damaged": {
                "title": "Erreur de fichier",
                "desc": "Fichier possiblement corrompu.",
                "help": "Réessayez."
            },
            "error_timeout": {
                "title": "Expiration",
                "desc": "Le serveur n'a pas répondu.",
                "help": "Rafraîchissez la page et réessayez."
            },
            "wait_timeout": {
                "title": "Expiration",
                "desc": "Fichier pas prêt.",
                "help": "Réessayez."
            }
        }
    },

    it: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Download PDF rapidi per Scribd",
            "status": "Pronto",
            "step1": "Apri il documento Scribd che vuoi scaricare.",
            "step2": "Clicca sul pulsante verde «Scarica» oppure su «Scarica» in questa finestra.",
            "step3": "Il file viene preparato e scaricato automaticamente.",
            "footer": "Sviluppato da Tarık Eler",
            "language": "Lingua",
            "engine_label": "Motore PDF",
            "engine_desc": "Entrambi i motori chiedono il nome del PDF prima del salvataggio",
            "settings": "Impostazioni estensione",
            "enable": "Attiva estensione",
            "enable_desc": "Disattivata = nessun download",
            "auto_close": "Chiudi scheda automaticamente",
            "auto_close_desc": "Chiudi al termine del download",
            "device_lang": "Lingua del dispositivo",
            "link_download": "Scarica da link",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Scarica",
            "invalid_url": "Incolla un link valido di documento Scribd.",
            "working": "Preparazione download...",
            "started": "Download avviato!",
            "engine_rendering": "Rendering pagine",
            "engine_assembling": "Creazione del PDF…",
            "engine_saving": "Download in corso…",
            "engine_failed": "Download non riuscito — riprova",
            "engine_done": "Download avviato!",
            "disabled": "L’estensione è disattivata nelle impostazioni.",
            "downloading": "Download in corso…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Download diretto",
            "preparing": "Avvio…",
            "working": "Preparazione PDF…",
            "rendering": "Rendering pagine",
            "assembling": "Creazione PDF…",
            "downloading": "Download in corso…",
            "done": "Download avviato",
            "failed": "Non riuscito — riprova",
            "disabled": "Estensione disattivata"
        },
        "pipeline": {
            "preparing": "Preparazione PDF · attendere",
            "step1": "Link ricevuto",
            "step2": "Preparazione PDF",
            "step3": "Pronto per il download",
            "note": "Pagine originali nascoste · completamente automatico",
            "dl_title": "Scarica PDF",
            "dl_sub": "Puoi modificare il nome del file prima di scaricare",
            "dl_action": "Scarica PDF",
            "cancel": "Annulla",
            "done": "Download avviato",
            "closing": "Questa scheda si chiuderà automaticamente",
            "downloading": "Download in corso…",
            "working": "Preparazione…",
            "rendering": "Rendersi",
            "failed": "Non riuscito — riprova",
            "err_link": "Impossibile connettersi. Riprova.",
            "err_pdf": "Impossibile ottenere il link PDF. Riprova.",
            "err_pdf2": "Link PDF non trovato. Aggiorna la pagina e riprova.",
            "err_download": "Download non riuscito: ",
            "err_unknown": "errore sconosciuto",
            "floating": "Torna al download automatico",
            "minimize": "Trascina o clicca per ridurre a icona"
        },
        "update": {
            "auto_update": "Aggiornamento automatico",
            "auto_desc": "Controlla nuove versioni su GitHub",
            "check": "Controlla ora gli aggiornamenti",
            "available": "Aggiornamento disponibile",
            "uptodate": "Aggiornato",
            "download": "Aggiorna",
            "newver": "Nuova versione",
            "current": "Versione attuale",
            "failed": "Controllo non riuscito",
            "last": "Ultimo controllo",
            "opening": "Apertura pagina release...",
            "downloaded": "Aggiornamento scaricato - completa l’installazione",
            "installing": "Installazione automatica...",
            "install_failed": "Installazione automatica non riuscita",
            "err_timeout": "Timeout di connessione — riprova",
            "err_host": "Aggiornatore nativo non disponibile",
            "err_network": "Impossibile raggiungere GitHub — riprova",
            "err_asset": "File della versione non trovato",
            "err_generic": "Errore imprevisto"
        },
        "toast": {
            "init": {
                "title": "Avvio",
                "desc": "Preparazione del link..."
            },
            "verify": {
                "title": "Verifica",
                "desc": "In attesa del controllo..."
            },
            "verify_done": {
                "title": "Verificato",
                "desc": "Elaborazione..."
            },
            "verify_manual": {
                "title": "Azione richiesta",
                "desc": "Spunta la casella.",
                "help": "Verifica manuale necessaria."
            },
            "wait": {
                "title": "Attesa",
                "desc": "Accodamento download..."
            },
            "redirect": {
                "title": "Reindirizzamento",
                "desc": "Verso il server file..."
            },
            "analyzing": {
                "title": "Analisi",
                "desc": "Scansione del documento..."
            },
            "validating": {
                "title": "Convalida",
                "desc": "Controllo del file..."
            },
            "success": {
                "title": "Successo!",
                "desc": "Documento scaricato con successo!"
            },
            "error_detected": {
                "title": "Errore del server",
                "desc": "Il server non ha potuto elaborare il file.",
                "help": "Riprova più tardi."
            },
            "error_damaged": {
                "title": "Errore file",
                "desc": "File forse corrotto.",
                "help": "Riprova."
            },
            "error_timeout": {
                "title": "Timeout",
                "desc": "Il server non ha risposto.",
                "help": "Aggiorna la pagina e riprova."
            },
            "wait_timeout": {
                "title": "Timeout",
                "desc": "File non pronto.",
                "help": "Riprova."
            }
        }
    },

    pt: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Downloads PDF rápidos para o Scribd",
            "status": "Pronto",
            "step1": "Abra o documento do Scribd que deseja baixar.",
            "step2": "Clique no botão verde «Baixar» ou em «Baixar» nesta janela.",
            "step3": "O arquivo é preparado e baixado automaticamente.",
            "footer": "Desenvolvido por Tarık Eler",
            "language": "Idioma",
            "engine_label": "Motor PDF",
            "engine_desc": "Ambos os motores pedem o nome do PDF antes de salvar",
            "settings": "Configurações da extensão",
            "enable": "Ativar extensão",
            "enable_desc": "Desativada = sem downloads",
            "auto_close": "Fechar guia automaticamente",
            "auto_close_desc": "Fechar após o download",
            "device_lang": "Idioma do dispositivo",
            "link_download": "Baixar do link",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Baixar",
            "invalid_url": "Cole um link válido de documento do Scribd.",
            "working": "Preparando download...",
            "started": "Download iniciado!",
            "engine_rendering": "Renderizando páginas",
            "engine_assembling": "Gerando o PDF…",
            "engine_saving": "Baixando…",
            "engine_failed": "Falha no download — tente novamente",
            "engine_done": "Download iniciado!",
            "disabled": "A extensão está desativada nas configurações.",
            "downloading": "Baixando…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Download direto",
            "preparing": "Iniciando…",
            "working": "Preparando PDF…",
            "rendering": "Renderizando páginas",
            "assembling": "Gerando PDF…",
            "downloading": "Baixando…",
            "done": "Download iniciado",
            "failed": "Falhou — tentar novamente",
            "disabled": "Extensão desativada"
        },
        "pipeline": {
            "preparing": "Preparando PDF · aguarde",
            "step1": "Link recebido",
            "step2": "Preparando PDF",
            "step3": "Pronto para baixar",
            "note": "Páginas originais ocultas · totalmente automático",
            "dl_title": "Baixar PDF",
            "dl_sub": "Você pode alterar o nome do arquivo antes de baixar",
            "dl_action": "Baixar PDF",
            "cancel": "Cancelar",
            "done": "Download iniciado",
            "closing": "Esta guia será fechada automaticamente",
            "downloading": "Baixando…",
            "working": "Preparando…",
            "rendering": "Renderizando",
            "failed": "Falhou — tentar novamente",
            "err_link": "Não foi possível conectar. Tente novamente.",
            "err_pdf": "Não foi possível obter o link do PDF. Tente novamente.",
            "err_pdf2": "Link do PDF não encontrado. Atualize a página e tente novamente.",
            "err_download": "Falha no download: ",
            "err_unknown": "erro desconhecido",
            "floating": "Voltar ao download automático",
            "minimize": "Arraste ou clique para minimizar"
        },
        "update": {
            "auto_update": "Atualização automática",
            "auto_desc": "Verificar novas versões no GitHub",
            "check": "Verificar atualizações agora",
            "available": "Atualização disponível",
            "uptodate": "Atualizado",
            "download": "Atualizar",
            "newver": "Nova versão",
            "current": "Versão atual",
            "failed": "Falha na verificação",
            "last": "Última verificação",
            "opening": "Abrindo página de lançamento...",
            "downloaded": "Atualização baixada - conclua a instalação",
            "installing": "Instalando automaticamente...",
            "install_failed": "Falha na instalação automática",
            "err_timeout": "Tempo limite esgotado — tente novamente",
            "err_host": "Atualizador nativo indisponível",
            "err_network": "Não foi possível acessar o GitHub — tente novamente",
            "err_asset": "Arquivo da versão não encontrado",
            "err_generic": "Erro inesperado"
        },
        "toast": {
            "init": {
                "title": "Inicializando",
                "desc": "Preparando link..."
            },
            "verify": {
                "title": "Verificando",
                "desc": "Aguardando verificação..."
            },
            "verify_done": {
                "title": "Verificado",
                "desc": "Processando..."
            },
            "verify_manual": {
                "title": "Ação necessária",
                "desc": "Marque a caixa.",
                "help": "Verificação manual necessária."
            },
            "wait": {
                "title": "Aguardando",
                "desc": "Na fila de download..."
            },
            "redirect": {
                "title": "Redirecionando",
                "desc": "Indo para o servidor de arquivos..."
            },
            "analyzing": {
                "title": "Analisando",
                "desc": "Escaneando documento..."
            },
            "validating": {
                "title": "Validando",
                "desc": "Verificando arquivo..."
            },
            "success": {
                "title": "Sucesso!",
                "desc": "Documento baixado com sucesso!"
            },
            "error_detected": {
                "title": "Erro do servidor",
                "desc": "O servidor não conseguiu processar o arquivo.",
                "help": "Tente novamente mais tarde."
            },
            "error_damaged": {
                "title": "Erro de arquivo",
                "desc": "Arquivo pode estar corrompido.",
                "help": "Tente novamente."
            },
            "error_timeout": {
                "title": "Tempo esgotado",
                "desc": "O servidor não respondeu.",
                "help": "Atualize a página e tente novamente."
            },
            "wait_timeout": {
                "title": "Tempo esgotado",
                "desc": "Arquivo não pronto.",
                "help": "Tente novamente."
            }
        }
    },

    ru: {
        "popup": {
            "title": "Scribd Download",
            "subtitle": "Быстрая загрузка PDF со Scribd",
            "status": "Готов",
            "step1": "Откройте документ Scribd, который хотите скачать.",
            "step2": "Нажмите зелёную кнопку «Скачать» или «Скачать» в этом окне.",
            "step3": "Файл подготовится и скачается автоматически.",
            "footer": "Разработал Tarık Eler",
            "language": "Язык",
            "engine_label": "PDF-движок",
            "engine_desc": "Оба движка спрашивают имя PDF перед сохранением",
            "settings": "Настройки расширения",
            "enable": "Включить расширение",
            "enable_desc": "Выключено = загрузок нет",
            "auto_close": "Закрывать вкладку автоматически",
            "auto_close_desc": "Закрывать после загрузки",
            "device_lang": "Язык устройства",
            "link_download": "Скачать по ссылке",
            "url_placeholder": "https://www.scribd.com/document/...",
            "download_action": "Скачать",
            "invalid_url": "Вставьте действительную ссылку на документ Scribd.",
            "working": "Подготовка загрузки...",
            "started": "Загрузка началась!",
            "engine_rendering": "Отрисовка страниц",
            "engine_assembling": "Создание PDF…",
            "engine_saving": "Загрузка…",
            "engine_failed": "Ошибка загрузки — повторите",
            "engine_done": "Загрузка началась!",
            "disabled": "Расширение отключено в настройках.",
            "downloading": "Загрузка…"
        },
        "overlay": {
            "title": "⚡ Scribd Download",
            "direct_btn": "Скачать напрямую",
            "preparing": "Запуск…",
            "working": "Подготовка PDF…",
            "rendering": "Отрисовка страниц",
            "assembling": "Создание PDF…",
            "downloading": "Загрузка…",
            "done": "Загрузка началась",
            "failed": "Ошибка — повторить",
            "disabled": "Расширение отключено"
        },
        "pipeline": {
            "preparing": "Подготовка PDF · пожалуйста, подождите",
            "step1": "Ссылка получена",
            "step2": "Подготовка PDF",
            "step3": "Готово к загрузке",
            "note": "Оригинальные страницы скрыты · полностью автоматически",
            "dl_title": "Скачать PDF",
            "dl_sub": "Вы можете изменить имя файла перед загрузкой",
            "dl_action": "Скачать PDF",
            "cancel": "Отмена",
            "done": "Загрузка началась",
            "closing": "Эта вкладка закроется автоматически",
            "downloading": "Загрузка…",
            "working": "Подготовка…",
            "rendering": "Отрисовка",
            "failed": "Ошибка — повторить",
            "err_link": "Не удалось подключиться. Попробуйте снова.",
            "err_pdf": "Не удалось получить ссылку на PDF. Попробуйте снова.",
            "err_pdf2": "Ссылка на PDF не найдена. Обновите страницу и попробуйте снова.",
            "err_download": "Ошибка загрузки: ",
            "err_unknown": "неизвестная ошибка",
            "floating": "Вернуться к автоматической загрузке",
            "minimize": "Перетащите или нажмите, чтобы свернуть"
        },
        "update": {
            "auto_update": "Автообновление",
            "auto_desc": "Проверять новые версии на GitHub",
            "check": "Проверить обновления сейчас",
            "available": "Доступно обновление",
            "uptodate": "Актуально",
            "download": "Обновить",
            "newver": "Новая версия",
            "current": "Текущая версия",
            "failed": "Проверка не удалась",
            "last": "Последняя проверка",
            "opening": "Открываем страницу релиза...",
            "downloaded": "Обновление загружено - завершите установку",
            "installing": "Автоматическая установка...",
            "install_failed": "Автоустановка не удалась",
            "err_timeout": "Тайм-аут соединения — повторите",
            "err_host": "Нативный обновитель недоступен",
            "err_network": "Не удалось связаться с GitHub — повторите",
            "err_asset": "Файл выпуска не найден",
            "err_generic": "Неожиданная ошибка"
        },
        "toast": {
            "init": {
                "title": "Инициализация",
                "desc": "Подготовка ссылки..."
            },
            "verify": {
                "title": "Проверка",
                "desc": "Ожидание проверки..."
            },
            "verify_done": {
                "title": "Проверено",
                "desc": "Обработка..."
            },
            "verify_manual": {
                "title": "Нужно действие",
                "desc": "Отметьте галочку.",
                "help": "Требуется ручная проверка."
            },
            "wait": {
                "title": "Ожидание",
                "desc": "Файл в очереди загрузки..."
            },
            "redirect": {
                "title": "Перенаправление",
                "desc": "К файловому серверу..."
            },
            "analyzing": {
                "title": "Анализ",
                "desc": "Сканирование документа..."
            },
            "validating": {
                "title": "Проверка файла",
                "desc": "Проверка файла..."
            },
            "success": {
                "title": "Готово!",
                "desc": "Документ успешно скачан!"
            },
            "error_detected": {
                "title": "Ошибка сервера",
                "desc": "Сервер не смог обработать файл.",
                "help": "Попробуйте позже."
            },
            "error_damaged": {
                "title": "Ошибка файла",
                "desc": "Файл может быть повреждён.",
                "help": "Попробуйте снова."
            },
            "error_timeout": {
                "title": "Тайм-аут",
                "desc": "Сервер не ответил.",
                "help": "Обновите страницу и попробуйте снова."
            },
            "wait_timeout": {
                "title": "Тайм-аут",
                "desc": "Файл не готов.",
                "help": "Попробуйте снова."
            }
        }
    }
};

if (typeof self !== 'undefined') { self.I18n = I18n; }
if (typeof window !== 'undefined') { window.I18n = I18n; }
if (typeof module !== 'undefined' && module.exports) { module.exports = I18n; }
