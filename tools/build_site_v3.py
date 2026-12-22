"""Builds the Tuck Me In site (tuckmein.github.io) in English and Turkish into ./out.

Pages per language: index (landing with the playable level), privacy, terms, support (contact + #delete).
The legal texts come from site/legal_en.py and site/legal_tr.py (the live texts)."""
import html, importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
BASE = 'https://tuckmein.github.io'
EMAIL = 'tuckmeinpuzzle@gmail.com'
APP_STORE = '#indir'  # TODO: the App Store link, once the listing is live


def legal(lang):
    p = os.path.join(HERE, '..', 'site', f'legal_{lang}.py')
    s = importlib.util.spec_from_file_location(f'legal_{lang}', p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


T = {
 'tr': dict(
  lang='tr', locale='tr_TR', other='en', other_name='English', name='Türkçe',
  title='Tuck Me In: Sevimli hayvanlarla uyku vakti bulmacası',
  desc='Kıvrılan battaniyeyi çiz, her hayvanın sayısı kadar hücreyi ört. Akşamları 1–3 dakikalık, sakin ve sevimli masal bulmacaları.',
  nav=['Nasıl oynanır', 'Dene', 'Masal kitapları', 'SSS'], download='Oyunu indir', sound='Ses',
  as_small='App Store’dan', as_big='İndirin', gp_small='GET IT ON', gp_big='Google Play', soon='YAKINDA',
  hero_eb='Masal gibi bir bulmaca', m_title='Tuck Me In’i indir', m_sub='Telefonunun kamerasıyla okut; cihazına uygun mağazayı açalım.', m_or='veya bir mağazaya dokun', m_close='Kapat', g_more='Bir bölüm daha', g_done='Web’deki bölümler bu kadar. Kalan yüzlerce bölüm uygulamada seni bekliyor.', hero_h1='Dostlarını battaniyeyle ört, uykuya yatır.',
  hero_p='Kıvrılan battaniyeyi çiz, her hayvanın sayısı kadar hücreyi ört. Akşamları 1–3 dakikalık, sakin ve sevimli masal bulmacaları.',
  how_eb='Nasıl oynanır', how_h='Üç adımda uyku vakti', how_p='Kuralı bir bakışta anlarsın. Gerisi sakin bir akşam oyunu.',
  steps=[('Başı bul, sayıya bak', 'Her hayvanın üstünde bir sayı var. Battaniye, baş dahil tam o kadar hücreyi örter.'),
         ('Battaniyeyi kıvırarak çiz', 'Parmağını sürükle, örtü dönsün, kıvrılsın. Takılırsan geri kısalt ya da ipucu al.'),
         ('Herkes uyuyunca biter', 'Bütün hücreler örtülünce ışıklar kısılır, hayvanlar uyur ve masal bir sayfa ilerler.')],
  pills=['3 can: hata yaparsan bir can gider', 'Takılırsan ipucu hazır', 'Kazandıkça Ay Tozu birikir'],
  try_eb='Dene', try_h='Bir bölümü hemen oyna', try_p='İndirmeden önce tarayıcında bir masal bulmacası çöz. Oyundaki ninni ve sesler burada da seninle.',
  g_book='Orman Masalı', g_kicker='ORMAN MASALI · BİR BÖLÜM', g_card='Üç dost uykuya hazır', g_play='Bu bölümü oyna',
  g_acts=['Geri al', 'Kaldır', 'Temizle', 'İpucu'], g_win='İyi geceler!', g_win_p='Üç dost da mışıl mışıl uyuyor. Uygulamada yüzlerce bölüm ve on masal seni bekliyor.',
  g_again='Bir bölüm daha', g_lost='Canların bitti', g_lost_p='Battaniye başka bir örtüye ya da başa çarptı. Bir daha dene!', g_retry='Yeniden dene',
  books_eb='Masal kitapları', books_h='Her kitap yeni bir dünya, yeni dostlar', books_p='Her kitapta 30–50 bölüm. Kitabı bitirince masal kapanır, yeni bir masal açılır.',
  b1=('Orman Masalı', 'Sıcak bir orman kulübesinde üç dost uyumaya hazırlanıyor.', 'Tavşan · Ayıcık · Kirpi'),
  b2=('Ay Işığı Çiftliği', 'Gece mavisi bir çiftlikte kuzu, buzağı ve civciv yatağa giriyor.', 'Kuzu · Buzağı · Civciv'),
  more='Ve 8 masal daha',
  shelf=['Kar Masalı', 'Okyanus Masalı', 'Bulut Masalı', 'Çöl Masalı', 'Bambu Masalı', 'Oyuncak Masalı', 'Kış Gecesi Şehri', 'Tropik Masal'],
  fr_eb='Dostlar', fr_h='Uykucu dostlarla tanış', fr_p='Her hayvanın kendi rengi, kendi deseni var. 10 kitapta 30 dost seni bekliyor.',
  friends=[('rabbit', 'Tavşan', 'Kulakları dik, gözleri uykulu.', 'forest'), ('bear', 'Ayıcık', 'Büyük bir esnemeyle başlar.', 'forest'),
           ('hedgehog', 'Kirpi', 'Dikenli ama çok yumuşak kalpli.', 'forest'), ('lamb', 'Kuzu', 'Bulut gibi yumuşak, ninni gibi sakin.', 'farm'),
           ('calf', 'Buzağı', 'Tatlı rüyalar görmeyi sever.', 'farm'), ('chick', 'Civciv', 'Minicik ama ilk o uyur.', 'farm')],
  faq_eb='SSS', faq_h='Sık sorulan sorular',
  faq=[('Oyun ücretsiz mi?', 'Evet, ücretsiz indirilir ve oynanır. Reklamsız oynamak ve ek Ay Tozu almak isteğe bağlıdır.'),
       ('İnternetsiz oynayabilir miyim?', 'Bölümler internetsiz oynanır. Reklam, satın alma ve günlük sıralama için bağlantı gerekir.'),
       ('Canım biterse ne olur?', 'Her denemede 3 canın var. Biterse reklam izleyerek aynı tahtada devam edebilir ya da yeniden başlayabilirsin.'),
       ('Günlük bulmaca ne zaman açılır?', '10. bölümü bitirdiğinde. Her gün yeni bir bulmaca gelir ve gece yarısı yenilenir.'),
       ('Süre baskısı var mı?', 'Hayır. Zamanlayıcı ve hız bonusu yok; sadece sen ve bulmaca varsın.'),
       ('Verilerimi nasıl silerim?', 'Oyunda Profil › Veriler › Verilerimi sil yolunu izle ya da <a href="support.html#delete">Verilerini sil</a> sayfamızdaki adımları kullan.')],
  cta_h='Hazır mısın?<br>Dostların uykuya hazır.', cta_p='Ücretsiz indir, ilk bölümden başla. Bir akşam, bir bulmaca, bir uyku masalı.',
  ft_tag='Hayvan dostlarını battaniyeyle ört, herkesi tatlı uykuya yatır.', ft_game='Oyun', ft_legal='Yasal', ft_help='Destek',
  ft_privacy='Gizlilik Politikası', ft_terms='Kullanım Koşulları', ft_contact='İletişim', ft_delete='Verilerini sil',
  ft_copy='© 2026 Tuck Me In. Tüm hakları saklıdır. Tuck Me In bir oyundur; tıbbi tavsiye yerine geçmez.', ft_lang='Dil',
  legal_eb='Yasal', priv_p='Hangi verileri neden işlediğimizi, nerede sakladığımızı ve haklarını sade bir dille anlattık.',
  terms_p='Oyunu oynarken geçerli kurallar, satın alımlar, abonelikler ve hakların.', toc='İÇİNDEKİLER',
  sup_eb='Destek', sup_h='Bize yaz', sup_p='Bir sorun mu var, bir fikrin mi? Her mesajı okuyoruz ve genellikle birkaç gün içinde yanıtlıyoruz.',
  cards=[('rabbit', '#e3f0dd', 'Oyun desteği', 'Oyunla ilgili sorun, satın alma veya ilerleme soruları için.'),
         ('bear', '#f6e1d3', 'Gizlilik ve veri talepleri', 'KVKK başvuruları, veri erişimi ve silme istekleri için.'),
         ('hedgehog', '#dce4f6', 'İş birliği ve basın', 'Basın, yayıncı ve iş ortaklığı soruları için.')],
  f_title='Mesaj gönder', f_name='Adın', f_mail='E-posta', f_topic='Konu', f_msg='Mesajın', f_msg_ph='Mesajını buraya yaz…',
  topics=['Oyun sorunu', 'Satın alma', 'Gizlilik ve veriler', 'Öneri', 'Diğer'], f_ok='Gizlilik Politikası’nı okudum.', f_send='Mesajı gönder',
  f_note='Gönder’e basınca e-posta uygulaman, konu ve mesajın dolu olarak tuckmeinpuzzle@gmail.com adresine açılır.',
  f_bad='Lütfen işaretli alanları doldur.', f_sent='E-posta uygulaman açılıyor…', f_subject='Tuck Me In',
  side_h='Uygulamadan da yazabilirsin', side_p='Oyunda Profil › Destek bölümünden yazarsan destek kodun mesaja kendiliğinden eklenir.', side_a='Sık sorulan sorulara bak',
  del_h='Verilerini sil', del_p='Oyunda hesap yok; verilerin rastgele bir oyuncu kimliğine bağlı. Uygulamadan birkaç dokunuşla ya da bize yazarak hepsini kalıcı olarak silebilirsin.',
  del_app='Uygulamadan sil (en hızlısı)',
  del_steps=[('phone-profile', 'Profil’i aç', 'Alt menüden Profil’e dokun ve aşağı kaydır.'), ('phone-data', 'Veriler’e gir', 'Listede Veriler satırına dokun.'),
             ('phone-delete', 'Verilerimi sil', 'Onay penceresinde Sil’e bas. İşlem geri alınamaz.')],
  del_gone='Silinenler', del_gone_l=['Takma adın ve hayvan resmin', 'Bölüm sonuçların, Rüya Puanın ve sıralama kayıtların', 'Şikâyet ve engellemelerin', 'Cihazdaki ilerleme, Ay Tozu, ipuçları ve rozetler'],
  del_kept='Yasal olarak saklananlar', del_kept_l=['Apple, Google Play ve RevenueCat’teki satın alma kayıtları, yasal süreler boyunca', 'Silmek aboneliği iptal etmez; aboneliği mağazadan iptal etmelisin'],
  warn_h='Aboneliğin varsa önce iptal et', warn_p='Verilerini silmek App Store veya Google Play aboneliğini kendiliğinden iptal etmez. iOS: Ayarlar › Apple Hesabı › Abonelikler · Android: Google Play › Ödemeler ve abonelikler.',
  df_h='Uygulamaya erişemiyor musun?', df_p='Uygulamayı sildiysen ya da açamıyorsan talebini buradan gönder. Destek kodunu biliyorsan ekle; Profil › Destek’te yazar.',
  df_mail='E-posta adresi', df_id='Takma ad veya destek kodu', df_id_ph='Örn. Uykucu Dost · TMI-4821', df_plat='Platform', df_plat_opts=['iOS veya Android seç', 'iOS (iPhone / iPad)', 'Android'],
  df_ok='Verilerimin kalıcı olarak silineceğini anlıyorum.', df_send='Silme talebi gönder', df_subject='Veri silme talebi',
  df_note='Gönder’e basınca e-posta uygulaman, bilgilerin dolu hazır bir mesajla tuckmeinpuzzle@gmail.com adresine açılır. En geç 30 gün içinde yanıtlarız.',
 ),
 'en': dict(
  lang='en', locale='en_US', other='tr', other_name='Türkçe', name='English',
  title='Tuck Me In: a cozy bedtime puzzle with sleepy animals',
  desc='Draw the curling blanket and cover as many squares as each animal’s number. Calm, cute bedtime puzzles of 1–3 minutes.',
  nav=['How to play', 'Try it', 'Story books', 'FAQ'], download='Get the game', sound='Sound',
  as_small='Download on the', as_big='App Store', gp_small='GET IT ON', gp_big='Google Play', soon='SOON',
  hero_eb='A puzzle like a bedtime story', m_title='Get Tuck Me In', m_sub='Scan with your phone’s camera and we’ll open the right store for your device.', m_or='or tap a store', m_close='Close', g_more='One more level', g_done='That’s all the levels on the web. Hundreds more are waiting in the app.', hero_h1='Tuck your friends in and send them to sleep.',
  hero_p='Draw the curling blanket and cover as many squares as each animal’s number. Calm, cute bedtime puzzles of 1–3 minutes.',
  how_eb='How to play', how_h='Bedtime in three steps', how_p='You get the rule at a glance. The rest is a calm evening game.',
  steps=[('Find the head, read the number', 'Every animal has a number. Its blanket covers exactly that many squares, head included.'),
         ('Draw the blanket around corners', 'Drag your finger and the blanket turns and curls. Stuck? Shorten it again or take a hint.'),
         ('Done when everyone sleeps', 'When every square is covered the lights dim, the animals fall asleep and the story turns a page.')],
  pills=['3 hearts: a mistake costs one', 'A hint is ready when you’re stuck', 'Win to collect Moon Dust'],
  try_eb='Try it', try_h='Play a level right now', try_p='Solve a bedtime puzzle in your browser before you download. The game’s lullaby and sounds come along.',
  g_book='The Forest Tale', g_kicker='THE FOREST TALE · ONE LEVEL', g_card='Three friends are ready for bed', g_play='Play this level',
  g_acts=['Undo', 'Remove', 'Clear', 'Hint'], g_win='Good night!', g_win_p='All three friends are fast asleep. Hundreds of levels and ten tales are waiting in the app.',
  g_again='One more level', g_lost='Out of hearts', g_lost_p='The blanket ran into another blanket or a head. Give it another go!', g_retry='Try again',
  books_eb='Story books', books_h='Every book is a new world with new friends', books_p='30–50 levels in each book. Finish one and its tale closes, then a new tale begins.',
  b1=('The Forest Tale', 'In a warm forest cabin, three friends get ready for bed.', 'Bunny · Bear cub · Hedgehog'),
  b2=('Moonlight Farm', 'On a midnight-blue farm, the lamb, calf and chick climb into bed.', 'Lamb · Calf · Chick'),
  more='And 8 more tales',
  shelf=['The Snow Tale', 'The Ocean Tale', 'The Cloud Tale', 'The Desert Tale', 'The Bamboo Tale', 'The Toy Tale', 'Winter Night City', 'The Tropical Tale'],
  fr_eb='Friends', fr_h='Meet the sleepy friends', fr_p='Every animal has its own colour and its own pattern. 30 friends wait across 10 books.',
  friends=[('rabbit', 'Bunny', 'Ears up, eyes sleepy.', 'forest'), ('bear', 'Bear cub', 'Starts with a big yawn.', 'forest'),
           ('hedgehog', 'Hedgehog', 'Prickly, with a very soft heart.', 'forest'), ('lamb', 'Lamb', 'Soft as a cloud, calm as a lullaby.', 'farm'),
           ('calf', 'Calf', 'Loves sweet dreams.', 'farm'), ('chick', 'Chick', 'Tiny, but always first asleep.', 'farm')],
  faq_eb='FAQ', faq_h='Frequently asked questions',
  faq=[('Is the game free?', 'Yes, it’s free to download and play. Playing without ads and extra Moon Dust are optional.'),
       ('Can I play offline?', 'Levels play offline. Ads, purchases and the daily ranking need a connection.'),
       ('What if I run out of hearts?', 'You have 3 hearts per try. If they run out, watch an ad to keep going on the same board, or start again.'),
       ('When does the daily puzzle open?', 'After you finish level 10. A new puzzle arrives every day and resets at midnight.'),
       ('Is there a timer?', 'No. No timer and no speed bonus; just you and the puzzle.'),
       ('How do I delete my data?', 'In the game go to Profile › Data › Delete my data, or follow the steps on our <a href="support.html#delete">Delete your data</a> page.')],
  cta_h='Ready?<br>Your friends are sleepy.', cta_p='Download for free and start with the first level. One evening, one puzzle, one bedtime story.',
  ft_tag='Tuck your animal friends in and send everyone to sweet sleep.', ft_game='Game', ft_legal='Legal', ft_help='Support',
  ft_privacy='Privacy Policy', ft_terms='Terms of Use', ft_contact='Contact', ft_delete='Delete your data',
  ft_copy='© 2026 Tuck Me In. All rights reserved. Tuck Me In is a game and not medical advice.', ft_lang='Language',
  legal_eb='Legal', priv_p='What data we process and why, where it is kept, and your rights, in plain words.',
  terms_p='The rules for playing, purchases, subscriptions and your rights.', toc='CONTENTS',
  sup_eb='Support', sup_h='Write to us', sup_p='A problem, or an idea? We read every message and usually reply within a few days.',
  cards=[('rabbit', '#e3f0dd', 'Game support', 'For problems with the game, purchases or progress.'),
         ('bear', '#f6e1d3', 'Privacy and data requests', 'For data access, correction and deletion requests.'),
         ('hedgehog', '#dce4f6', 'Partnerships and press', 'For press, publishers and partnership questions.')],
  f_title='Send a message', f_name='Your name', f_mail='Email', f_topic='Topic', f_msg='Your message', f_msg_ph='Write your message here…',
  topics=['Game problem', 'Purchase', 'Privacy and data', 'Idea', 'Other'], f_ok='I have read the Privacy Policy.', f_send='Send message',
  f_note='Send opens your email app with the topic and your message filled in, addressed to tuckmeinpuzzle@gmail.com.',
  f_bad='Please fill in the marked fields.', f_sent='Opening your email app…', f_subject='Tuck Me In',
  side_h='You can also write from the app', side_p='Write from Profile › Support in the game and your support code is added to the message for you.', side_a='See the FAQ',
  del_h='Delete your data', del_p='There are no accounts in the game; your data is tied to a random player ID. Delete all of it for good in a few taps in the app, or by writing to us.',
  del_app='Delete in the app (fastest)',
  del_steps=[('phone-profile', 'Open Profile', 'Tap Profile in the bottom bar and scroll down.'), ('phone-data', 'Go to Data', 'Tap the Data row in the list.'),
             ('phone-delete', 'Delete my data', 'Tap Delete in the confirmation. This can’t be undone.')],
  del_gone='What is deleted', del_gone_l=['Your nickname and animal picture', 'Your level results, Dream Points and ranking entries', 'Your reports and blocks', 'Progress, Moon Dust, hints and badges on your device'],
  del_kept='What the law lets us keep', del_kept_l=['Purchase records at Apple, Google Play and RevenueCat, for the legal periods', 'Deleting does not cancel a subscription; cancel it in the store'],
  warn_h='Have a subscription? Cancel it first', warn_p='Deleting your data does not cancel an App Store or Google Play subscription. iOS: Settings › Apple Account › Subscriptions · Android: Google Play › Payments & subscriptions.',
  df_h='Can’t open the app?', df_p='If you deleted the app or can’t open it, send your request here. Add your support code if you know it; it’s in Profile › Support.',
  df_mail='Email address', df_id='Nickname or support code', df_id_ph='e.g. Sleepy Friend · TMI-4821', df_plat='Platform', df_plat_opts=['Choose iOS or Android', 'iOS (iPhone / iPad)', 'Android'],
  df_ok='I understand my data will be deleted for good.', df_send='Send deletion request', df_subject='Data deletion request',
  df_note='Send opens your email app with a ready message to tuckmeinpuzzle@gmail.com. We reply within 30 days at the latest.',
 ),
}

e = html.escape


def stores(t, light=False, ids=''):
    return (f'<div class="stores"{ids}>'
            f'<a class="store-img" href="{APP_STORE}" rel="noopener" aria-label="App Store"><img src="../assets/img/btn-app-store.svg" alt="Download on the App Store" width="205" height="63"></a>'
            f'<span class="store-img is-soon" aria-label="Google Play ({t["soon"]})"><img src="../assets/img/btn-google-play.svg" alt="Get it on Google Play, soon" width="264" height="62"></span>'
            '</div>')


def modal(t):
    return f'''<dialog class="modal" id="get" aria-labelledby="get-title">
<div class="modal-card"><img class="modal-mascot" src="../assets/img/head-rabbit-awake.webp" alt="" width="150" height="150">
<button class="modal-close" data-close aria-label="{t['m_close']}"><i class="ph-bold ph-x"></i></button>
<h2 id="get-title" tabindex="-1">{t['m_title']}</h2><p class="modal-sub">{t['m_sub']}</p>
<div class="qr-box"><img src="../assets/img/qr-get.png" alt="" width="220" height="220"></div>
<p class="modal-or">{t['m_or']}</p>{stores(t)}</div></dialog>
'''


def head(t, title, desc, path):
    other = '/' + t['other'] + '/' + path
    return f'''<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#0b1130">
<link rel="canonical" href="{BASE}/{t['lang']}/{path}">
<link rel="alternate" hreflang="{t['lang']}" href="{BASE}/{t['lang']}/{path}">
<link rel="alternate" hreflang="{t['other']}" href="{BASE}{other}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{BASE}/assets/img/scene-success-forest.webp"><meta property="og:locale" content="{t['locale']}">
<link rel="icon" href="../favicon.png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/bold/style.css">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/fill/style.css">
<link rel="stylesheet" href="../assets/css/site.css">
<script>try{{localStorage.setItem('tmi-lang','{t['lang']}')}}catch(e){{}}</script>
</head>
<body>
<a class="skip" href="#main">{'İçeriğe geç' if t['lang'] == 'tr' else 'Skip to content'}</a>
'''


def nav(t, home=''):
    links = ''.join(f'<a href="{home}#{i}">{e(n)}</a>' for i, n in zip(['nasil', 'dene', 'kitaplar', 'sss'], t['nav']))
    return f'''<header class="nav"><div class="container">
<a class="nav-logo" href="index.html" aria-label="Tuck Me In"><img src="../assets/img/logo.webp" alt="Tuck Me In" width="62" height="46"></a>
<nav class="nav-links" aria-label="{e(t['nav'][0])}">{links}</nav>
<div class="nav-right"><button class="icon-btn" data-sound-toggle aria-pressed="true" aria-label="{t['sound']}"><i class="ph-bold ph-speaker-high"></i></button>
<a class="btn btn-small" href="{home}#indir" data-open-get>{e(t['download'])}</a></div>
</div></header>
'''


def footer(t, path):
    o = t['other']
    return f'''<footer class="footer"><div class="container">
<div class="foot-top">
<div class="foot-brand"><img src="../assets/img/logo.webp" alt="Tuck Me In" width="129" height="96"><p>{e(t['ft_tag'])}</p></div>
<div class="foot-cols">
<div><h4>{t['ft_game']}</h4><a href="index.html#nasil">{t['nav'][0]}</a><a href="index.html#dene">{t['nav'][1]}</a><a href="index.html#kitaplar">{t['nav'][2]}</a><a href="index.html#sss">{t['nav'][3]}</a></div>
<div><h4>{t['ft_legal']}</h4><a href="privacy.html">{t['ft_privacy']}</a><a href="terms.html">{t['ft_terms']}</a></div>
<div><h4>{t['ft_help']}</h4><a href="support.html">{t['ft_contact']}</a><a href="support.html#delete">{t['ft_delete']}</a><a href="mailto:{EMAIL}">{EMAIL}</a></div>
</div></div>
<div class="foot-line"></div>
<div class="foot-bottom"><span>{e(t['ft_copy'])}</span>
<div class="foot-tools">
<button class="sound-chip" data-sound-toggle aria-pressed="true"><i class="ph-bold ph-speaker-high"></i>{t['sound']}</button>
<details class="lang"><summary aria-label="{t['ft_lang']}"><i class="ph-bold ph-globe-simple"></i>{t['name']}<i class="ph-bold ph-caret-down"></i></summary>
<div class="lang-menu"><a href="../{t['lang']}/{path}" data-lang="{t['lang']}" aria-current="true">{t['name']}<i class="ph-bold ph-check"></i></a><a href="../{o}/{path}" data-lang="{o}" hreflang="{o}">{t['other_name']}</a></div></details>
</div></div>
</div></footer>
<div class="toast" role="status" aria-live="polite"></div>
<script src="../assets/js/audio.js"></script>
<script src="../assets/js/main.js"></script>
'''


HILLS = '''<svg viewBox="0 0 2000 300" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7550"/><stop offset="1" stop-color="#22432f"/></linearGradient>
<linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5d40"/><stop offset="1" stop-color="#173022"/></linearGradient></defs>
<path d="M0 170 C 300 90 620 120 900 150 C 1200 185 1500 80 2000 140 L2000 300 L0 300Z" fill="url(#h2)" opacity=".9"/>
<path d="M0 230 C 380 150 760 190 1040 200 C 1360 212 1650 160 2000 210 L2000 300 L0 300Z" fill="url(#h1)"/></svg>'''


def index(t):
    L = t['lang']
    words = ' '.join(f'<span class="w" style="animation-delay:{0.2 + i * 0.07:.2f}s">{e(w)}</span>' for i, w in enumerate(t['hero_h1'].split()))
    steps = ''.join(f'<article class="step"><div class="step-img"><img src="../assets/img/step-{i + 1}.webp" alt="" loading="lazy" width="328" height="320"></div><h3>{e(a)}</h3><p>{e(b)}</p></article>' for i, (a, b) in enumerate(t['steps']))
    pills = ''.join(f'<span class="pill"><img src="../assets/img/{ic}.webp" alt="">{e(p)}</span>' for ic, p in zip(['icon-heart', 'icon-hint', 'icon-moon-dust'], t['pills']))
    shelf = ''.join(f'<a href="#dene"><img src="../assets/img/book-{k}.webp" alt="" loading="lazy"><b>{e(n)}</b></a>' for k, n in zip(['snow', 'ocean', 'cloud', 'desert', 'bamboo', 'toys', 'city', 'tropical'], t['shelf']))

    def book(cls, b, heads):
        av = ''.join(f'<span><img src="../assets/img/head-{h}-awake.webp" alt=""></span>' for h in heads)
        return f'<article class="book-card {cls}" data-reveal="pop"><img class="cover" src="../assets/img/book-{cls}.webp" alt="" loading="lazy"><div><h3>{e(b[0])}</h3><p>{e(b[1])}</p><div class="avatars">{av}</div><small>{e(b[2])}</small></div></article>'
    rings = {'rabbit': '#bfe6ec', 'bear': '#f3d9e6', 'hedgehog': '#d6dbf5', 'lamb': '#e8f0d0', 'calf': '#f6e1d3', 'chick': '#fbefb5'}
    friends = ''.join(f'<article class="friend"><div class="ring" style="background:{rings[k]}"><img class="awake" src="../assets/img/head-{k}-awake.webp" alt="" loading="lazy"><img class="asleep" src="../assets/img/head-{k}-asleep.webp" alt="" loading="lazy"></div><h3>{e(n)}</h3><p>{e(d)}</p><span class="tag {b}">{e(t["b1"][0] if b == "forest" else t["b2"][0])}</span></article>' for k, n, d, b in t['friends'])
    qs = [f'<article class="q"><span class="mark">?</span><div><h3>{e(q)}</h3><p>{a}</p></div></article>' for q, a in t['faq']]
    acts = t['g_acts']
    gstr = json.dumps({'book': t['g_book']}, ensure_ascii=False)
    return head(t, t['title'], t['desc'], '') + nav(t) + f'''<main id="main">
<section class="hero" aria-label="Tuck Me In">
<canvas class="stars" aria-hidden="true"></canvas>
<div class="layer moon-glow" data-depth=".3" aria-hidden="true"></div>
<div class="layer hills" data-depth=".6" aria-hidden="true">{HILLS}</div>
<div class="layer bed" data-depth="1"><img src="../assets/img/scene-success-forest.webp" alt="{'Battaniyelerinin altında uyuyan tavşan, ayıcık ve kirpi' if L == 'tr' else 'A bunny, a bear cub and a hedgehog asleep under their blankets'}" width="903" height="507"><div class="zz" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div></div>
<div class="hero-copy container">
<p class="eyebrow on-dark">{e(t['hero_eb'])}</p>
<h1>{words}</h1>
{stores(t, light=True)}
</div>
</section>

<div class="sheet" data-light>
<section class="how" id="nasil"><div class="container">
<div class="head" data-reveal><p class="eyebrow">{e(t['how_eb'])}</p><h2 class="h2">{e(t['how_h'])}</h2><p class="lead">{e(t['how_p'])}</p></div>
<div class="steps" data-stagger="pop">{steps}</div>
<div class="pills" data-stagger>{pills}</div>
</div></section>
</div>

<section class="dene" id="dene"><div class="dene-stage">
<div class="dene-panel dark">
<canvas class="dene-stars" aria-hidden="true"></canvas><div class="dene-glow" aria-hidden="true"></div>
<div class="head"><p class="eyebrow">{e(t['try_eb'])}</p><h2 class="h2">{e(t['try_h'])}</h2><p class="lead">{e(t['try_p'])}</p></div>
<div class="phone"><div class="phone-screen">
<div class="game" data-game>
<div class="g-top"><span></span><div class="g-title"><b>{e(t['g_book'])}</b></div><div class="g-hearts"></div></div>
<div class="g-board"><canvas aria-label="{e(t['try_h'])}"></canvas></div>
<div class="g-chips"></div>
<div class="g-actions">
<button class="g-act" data-act="undo"><span class="ring"><i class="ph-bold ph-arrow-u-up-left"></i></span>{acts[0]}</button>
<button class="g-act" data-act="remove"><span class="ring"><i class="ph-bold ph-x"></i></span>{acts[1]}</button>
<button class="g-act" data-act="clear"><span class="ring"><i class="ph-bold ph-arrow-clockwise"></i></span>{acts[2]}</button>
<button class="g-act hint" data-act="hint"><span class="ring"><img src="../assets/img/icon-hint.webp" alt=""><span class="g-hint-badge">3</span></span>{acts[3]}</button>
</div>
<div class="g-veil start"><div class="g-card"><div class="k">{e(t['g_kicker'])}</div><h3>{e(t['g_card'])}</h3><button class="play-btn" data-act="play">{e(t['g_play'])}</button></div></div>
<div class="g-veil win"><div class="g-result"><img class="scene" src="../assets/img/scene-success-forest.webp" alt=""><h3>{e(t['g_win'])}</h3><p>{e(t['g_win_p'])}</p>{stores(t, light=True)}<button class="g-link" data-act="again">{e(t['g_more'])} <span data-left></span></button><p class="g-done" hidden>{e(t['g_done'])}</p></div></div>
<div class="g-veil lost"><div class="g-card"><h3>{e(t['g_lost'])}</h3><p>{e(t['g_lost_p'])}</p><button class="play-btn" data-act="retry">{e(t['g_retry'])}</button></div></div>
</div></div></div>
</div></div></section>

<div class="swap" data-swap>
<section class="books dark" id="kitaplar"><div class="container">
<div class="head" data-reveal><p class="eyebrow">{e(t['books_eb'])}</p><h2 class="h2">{e(t['books_h'])}</h2><p class="lead">{e(t['books_p'])}</p></div>
<div class="book-grid">{book('forest', t['b1'], ['rabbit', 'bear', 'hedgehog'])}{book('farm', t['b2'], ['lamb', 'calf', 'chick'])}</div>
<p class="shelf-title" data-reveal>{e(t['more'])}</p>
<div class="shelf" data-stagger="pop">{shelf}</div>
</div></section>

<section class="friends" data-day><div class="container">
<div class="head" data-reveal><p class="eyebrow">{e(t['fr_eb'])}</p><h2 class="h2">{e(t['fr_h'])}</h2><p class="lead">{e(t['fr_p'])}</p></div>
<div class="friend-row" data-stagger="pop">{friends}</div>
</div></section>

<section class="faq" id="sss" data-day><div class="container">
<div class="head" data-reveal><p class="eyebrow">{e(t['faq_eb'])}</p><h2 class="h2">{e(t['faq_h'])}</h2></div>
<div class="faq-grid"><div class="faq-col" data-stagger>{''.join(qs[0::2])}</div><div class="faq-col" data-stagger>{''.join(qs[1::2])}</div></div>
</div></section>
</div>

<section class="cta" id="indir"><div class="container">
<div class="cta-copy" data-stagger><h2>{t['cta_h']}</h2><p>{e(t['cta_p'])}</p>{stores(t)}</div>
<div class="cta-art" data-reveal="pop"><img src="../assets/img/scene-success-forest.webp" alt="" loading="lazy"></div>
</div></section>
</main>
<script>window.TMI={{lang:'{L}',base:'../assets/',str:{gstr}}};</script>
<script src="../assets/js/game.js" defer></script>
''' + modal(t) + footer(t, '') + '</body></html>\n'


def legal_page(t, which):
    m = legal(t['lang'])
    body = getattr(m, which)
    title = re.search(r'<h1>(.*?)</h1>', body).group(1)
    n = [0]

    def h2(mo):
        n[0] += 1
        return f'<h2 id="s{n[0]}">{mo.group(1)}</h2>'
    body = re.sub(r'<h2>(.*?)</h2>', h2, body)
    toc = ''.join(f'<a href="#s{i + 1}">{x}</a>' for i, x in enumerate(re.findall(r'<h2 id="s\d+">(.*?)</h2>', body)))
    sub = t['priv_p'] if which == 'privacy' else t['terms_p']
    page = f'{which}.html'
    return head(t, f'{html.unescape(title)} · Tuck Me In', sub, page) + nav(t, 'index.html') + f'''<main id="main">
<section class="page-head"><div class="container"><div data-stagger><p class="eyebrow on-dark">{t['legal_eb']}</p><h1>{title}</h1><p>{e(sub)}</p></div>
<img class="art" src="../assets/img/reading-rabbit.webp" alt="" width="240" height="240"></div></section>
<section class="page-body" data-light><div class="container legal">
<nav class="toc" aria-label="{t['toc']}"><h4>{t['toc']}</h4>{toc}</nav>
<article class="doc" data-reveal>{body}</article>
</div></section>
</main>
''' + modal(t) + footer(t, page) + '</body></html>\n'


def support(t):
    cards = ''.join(f'<article class="card"><div class="ring" style="background:{bg}"><img src="../assets/img/head-{h}-awake.webp" alt=""></div><h3>{e(a)}</h3><p>{e(b)}</p><a class="mail" href="mailto:{EMAIL}">{EMAIL}</a></article>' for h, bg, a, b in t['cards'])
    chips = ''.join(f'<button type="button" class="chip-option{" is-on" if i == 0 else ""}" aria-pressed="{"true" if i == 0 else "false"}">{e(x)}</button>' for i, x in enumerate(t['topics']))
    dsteps = ''.join(f'<article class="del-step"><div class="vis"><span class="num">{i + 1}</span><div class="ph"><img src="../assets/img/{img}.webp" alt="" loading="lazy"></div></div><h3>{e(a)}</h3><p>{e(b)}</p></article>' for i, (img, a, b) in enumerate(t['del_steps']))
    gone = ''.join(f'<li><i class="ph-bold ph-check"></i>{e(x)}</li>' for x in t['del_gone_l'])
    kept = ''.join(f'<li><i class="ph-bold ph-info"></i>{e(x)}</li>' for x in t['del_kept_l'])
    opts = ''.join(f'<option value="{"" if i == 0 else e(o)}">{e(o)}</option>' for i, o in enumerate(t['df_plat_opts']))
    return head(t, f'{t["sup_h"]} · Tuck Me In', t['sup_p'], 'support.html') + nav(t, 'index.html') + f'''<main id="main">
<section class="page-head"><div class="container"><div data-stagger><p class="eyebrow on-dark">{t['sup_eb']}</p><h1>{t['sup_h']}</h1><p>{e(t['sup_p'])}</p></div>
<img class="art" src="../assets/img/reading-rabbit.webp" alt="" width="240" height="240"></div></section>
<section class="page-body" data-light><div class="container">
<div class="cards3" data-stagger="pop">{cards}</div>
<div class="form-row">
<form class="form" data-mail data-subject="{e(t['f_subject'])}" data-bad="{e(t['f_bad'])}" data-sent="{e(t['f_sent'])}" novalidate data-reveal>
<h2>{t['f_title']}</h2>
<div class="two"><div class="field"><label for="cn">{t['f_name']}</label><input id="cn" required data-line="{e(t['f_name'])}" autocomplete="name"></div>
<div class="field"><label for="ce">{t['f_mail']}</label><input id="ce" type="email" required data-line="{e(t['f_mail'])}" autocomplete="email" placeholder="ornek@eposta.com"></div></div>
<div class="field"><span class="lbl">{t['f_topic']}</span><div class="chips" role="group">{chips}</div></div>
<div class="field"><label for="cm">{t['f_msg']}</label><textarea id="cm" required placeholder="{e(t['f_msg_ph'])}"></textarea></div>
<label class="check"><input type="checkbox" required>{e(t['f_ok'])}</label>
<div><button class="btn" type="submit"><i class="ph-bold ph-paper-plane-tilt"></i>{t['f_send']}</button></div>
<p class="note">{e(t['f_note'])}</p>
</form>
<aside class="side" data-reveal><img src="../assets/img/scene-success-forest.webp" alt="" loading="lazy"><h3>{e(t['side_h'])}</h3><p>{e(t['side_p'])}</p><a href="index.html#sss">{e(t['side_a'])}</a></aside>
</div>

<div id="delete" style="scroll-margin-top:100px;padding-top:96px">
<div class="head" data-reveal style="text-align:left;margin-bottom:24px"><p class="eyebrow">{t['sup_eb']}</p><h2 class="h2">{e(t['del_h'])}</h2><p class="lead" style="margin-left:0">{e(t['del_p'])}</p></div>
<h3 class="h-sec" data-reveal>{e(t['del_app'])}</h3>
<div class="del-steps" data-stagger="pop">{dsteps}</div>
<div class="lists" data-stagger><div class="card ok"><h3 style="margin-top:0">{e(t['del_gone'])}</h3><ul>{gone}</ul></div><div class="card info"><h3 style="margin-top:0">{e(t['del_kept'])}</h3><ul>{kept}</ul></div></div>
<div class="warn" data-reveal><h3>{e(t['warn_h'])}</h3><p>{e(t['warn_p'])}</p></div>
<div class="card del-form" data-reveal>
<div class="intro"><h3 class="h-sec">{e(t['df_h'])}</h3><p class="lead" style="margin:0">{e(t['df_p'])}</p><img src="../assets/img/hug-rabbit.webp" alt="" loading="lazy"></div>
<form data-mail data-subject="{e(t['df_subject'])}" data-bad="{e(t['f_bad'])}" data-sent="{e(t['f_sent'])}" novalidate style="display:grid;gap:18px">
<div class="field"><label for="de">{t['df_mail']}</label><input id="de" type="email" required data-line="{e(t['df_mail'])}" autocomplete="email" placeholder="ornek@eposta.com"></div>
<div class="field"><label for="di">{t['df_id']}</label><input id="di" data-line="{e(t['df_id'])}" placeholder="{e(t['df_id_ph'])}"></div>
<div class="field"><label for="dp">{t['df_plat']}</label><select id="dp" required data-line="{e(t['df_plat'])}">{opts}</select></div>
<label class="check"><input type="checkbox" required>{e(t['df_ok'])}</label>
<button class="btn" type="submit"><i class="ph-bold ph-trash"></i>{t['df_send']}</button>
<p class="note">{e(t['df_note'])}</p>
</form></div>
</div>
</div></section>
</main>
''' + modal(t) + footer(t, 'support.html') + '</body></html>\n'


ROOT = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tuck Me In</title><meta name="theme-color" content="#0b1130"><link rel="icon" href="favicon.png">
<link rel="alternate" hreflang="tr" href="https://tuckmein.github.io/tr/"><link rel="alternate" hreflang="en" href="https://tuckmein.github.io/en/">
<script>
(function(){var l=null;try{l=localStorage.getItem('tmi-lang')}catch(e){}
if(l!=='tr'&&l!=='en'){var ls=navigator.languages||[navigator.language||'en'];l=ls.some(function(x){return /^tr/i.test(x)})?'tr':'en';}
location.replace(l+'/index.html'+location.hash);})();
</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1130;font-family:system-ui,sans-serif}a{color:#fff3d6;margin:0 12px;font-weight:700}</style>
</head><body><p><a href="en/index.html">English</a><a href="tr/index.html" lang="tr">Türkçe</a></p></body></html>
'''

GET = """<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tuck Me In</title>
<script>
// The QR code lands here: iPhone and iPad go to the App Store, everything else to the site's download section.
var APP_STORE = '';  // TODO: the App Store link, once the listing is live
var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
location.replace(ios && APP_STORE ? APP_STORE : '../#indir');
</script></head><body></body></html>
"""

if __name__ == '__main__':
    for L, t in T.items():
        d = os.path.join(OUT, L)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(index(t))
        open(os.path.join(d, 'privacy.html'), 'w').write(legal_page(t, 'privacy'))
        open(os.path.join(d, 'terms.html'), 'w').write(legal_page(t, 'terms'))
        open(os.path.join(d, 'support.html'), 'w').write(support(t))
    open(os.path.join(OUT, 'index.html'), 'w').write(ROOT)
    os.makedirs(os.path.join(OUT, 'get'), exist_ok=True)
    open(os.path.join(OUT, 'get', 'index.html'), 'w').write(GET)
    print('built')
