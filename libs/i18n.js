/**
 * Scribd Download
 * Localization Library
 * Created by Tarık Eler (https://github.com/TARIKTR1099)
 */

const I18n = {
    tr: {
        popup: {
            title: "Scribd Download",
            subtitle: "Döküman İndirici",
            status: "Sistem Aktif",
            how_to: "NASIL KULLANILIR?",
            step1: "İndirmek istediğiniz Scribd dökümanını açın.",
            step2: "Sayfadaki mavi 'İndir' butonu sizi panele aktaracaktır.",
            step3: "Panelden tarama işlemini başlatıp PDF olarak kaydedin.",
            footer: "Developed by Tarık Eler"
        },
        overlay: {
            title: "⚡ Scribd Download",
            id: "ID:",
            file: "Dosya Adı:",
            hq_native_btn: "Sunucudan Ayıkla",
            hq_native_sub: "En iyi orijinal kalite",
            hq_native_badge: "RECO",
            hq_fit_btn: "Standart Tarama",
            hq_fit_sub: "Ekran görüntüsü",
            hq_fit_badge: "STANDART",
            vec_btn: "Dışardan İndir",
            vec_btn_sub: "Sunucu üzerinden",
            vec_badge: "En İyi Kalite",
            feedback_pause: "⚠️ Bekleme Modu",
            feedback_desc: "Lütfen tarama bitene kadar bu sekmeyi aktif tutun.",
            states: {
                loading: "Taranıyor...",
                saving: "Dosya Hazırlanıyor...",
                success: "İşlem Tamamlandı!",
                error: "Hata Oluştu: "
            },
            credit: "By Tarık Eler"
        },
        toast: {
            init: { title: "Başlatılıyor", desc: "Bağlantı hazırlanıyor..." },
            verify: { title: "Doğrulanıyor", desc: "Robot kontrolü bekleniyor..." },
            verify_done: { title: "Doğrulandı", desc: "İşlem devam ediyor..." },
            verify_manual: { title: "Eylem Gerekli", desc: "Lütfen kutucuğu işaretleyin.", help: "Doğrulama otomatik geçilemedi." },
            wait: { title: "Bekleniyor", desc: "İndirme sırası bekleniyor..." },
            redirect: { title: "Yönlendiriliyor", desc: "Dosya sunucusuna gidiliyor..." },
            analyzing: { title: "Analiz Ediliyor", desc: "Döküman taranıyor..." },
            validating: { title: "Kontrol Ediliyor", desc: "Dosya doğrulanıyor..." },
            success: { title: "Başarılı!", desc: "Döküman başarıyla indirildi!" },
            error_detected: { title: "Sunucu Hatası", desc: "Lütfen Standart Tarama'yı deneyin.", help: "Sunucu bu dosyayı işleyemedi." },
            error_damaged: { title: "Dosya Hatası", desc: "Dosya bozuk olabilir.", help: "Diğer metodu deneyin." },
            error_timeout: { title: "Zaman Aşımı", desc: "Sunucu yanıt vermedi.", help: "Sayfayı yenileyip tekrar deneyin." },
            wait_timeout: { title: "Zaman Aşımı", desc: "Dosya hazırlanmadı.", help: "Tekrar deneyin." }
        }
    },
    en: {
        popup: {
            title: "Scribd Download",
            subtitle: "Document Downloader",
            status: "System Active",
            how_to: "HOW TO USE?",
            step1: "Open the Scribd document you want to download.",
            step2: "Click the blue 'Download' button to open the panel.",
            step3: "Start the scan and save it as a PDF.",
            footer: "Developed by Tarık Eler"
        },
        overlay: {
            title: "⚡ Scribd Download",
            id: "ID:",
            file: "File:",
            pages: "Pages:",
            analyzing: "Calculating...",
            activate: "Download Mode",
            hq_fit_btn: "Standard Scan",
            hq_fit_sub: "Screen capture",
            hq_fit_badge: "STANDARD",
            vec_btn: "External Download",
            vec_btn_sub: "Server-side",
            vec_badge: "Best Quality",
            feedback_pause: "⚠️ Pause Mode",
            feedback_desc: "Please keep this tab active until the scan is finished.",
            states: {
                loading: "Scanning...",
                saving: "Preparing File...",
                success: "Process Completed!",
                error: "Error Occurred: "
            },
            credit: "By Tarık Eler"
        },
        toast: {
            init: { title: "Initializing", desc: "Preparing link..." },
            verify: { title: "Verifying", desc: "Waiting for robot check..." },
            verify_done: { title: "Verified", desc: "Processing..." },
            verify_manual: { title: "Action Required", desc: "Please check the box.", help: "Manual verification needed." },
            wait: { title: "Waiting", desc: "Queueing download..." },
            redirect: { title: "Redirecting", desc: "Moving to file server..." },
            analyzing: { title: "Analyzing", desc: "Scanning document..." },
            validating: { title: "Validating", desc: "Checking file..." },
            success: { title: "Success!", desc: "Document downloaded successfully!" },
            error_detected: { title: "Server Error", desc: "Please try Standard Scan mode.", help: "Server couldn't process this file." },
            error_damaged: { title: "File Error", desc: "File might be corrupted.", help: "Try other method." },
            error_timeout: { title: "Timeout", desc: "Server didn't respond.", help: "Refresh and try again." },
            wait_timeout: { title: "Timeout", desc: "File not ready.", help: "Try again." }
        }
    }
};

if (typeof self !== 'undefined') { self.I18n = I18n; }
if (typeof window !== 'undefined') { window.I18n = I18n; }
if (typeof module !== 'undefined' && module.exports) { module.exports = I18n; }

// pair-extraordinaire collaboration marker
