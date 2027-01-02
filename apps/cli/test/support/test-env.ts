// Tes tidak boleh memutar suara sungguhan: audio dimatikan lewat env (lihat lib/audio.ts).
// Teks memakai bahasa Indonesia (default proyek). Bahasa sistem diabaikan agar hasil tidak bergantung mesin.
process.env.LC_ALL = '';
process.env.LC_MESSAGES = '';
process.env.LANG = 'id_ID.UTF-8';
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';
