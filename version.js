// অ্যাপের তথ্য: সংস্করণ, তারিখ ও নির্মাতার তথ্য শুধু এখানে বদলাবে।
// অ্যাপের সব জায়গার সংস্করণ (সেটিংস, "অ্যাপ সম্পর্কে") এখান থেকেই আসে।
window.APP_ABOUT = {
  appName: 'গোল্ডেন স্টার প্রাইভেট সেন্টার',
  ver: 'v7.18.12',
  date: '০২ জানুয়ারি ২০২৭',
  creator: {
    lead: 'Apps Developed by',
    name: 'Md. Zulfiker Nayem',
    bio: '',
    links: [
      { t: 'ফেসবুক', s: 'Zulfiker Nayem', i: 'fb', u: 'https://www.facebook.com/share/1HQYVsMSVw/' },
      { t: 'হোয়াটসঅ্যাপ', s: '01622964953', i: 'wa', u: 'https://wa.me/8801622964953?s=t' }
    ]
  }
};
window.APP_VER = [window.APP_ABOUT.ver, window.APP_ABOUT.date].filter(Boolean).join(' · ');
