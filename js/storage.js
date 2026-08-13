// ========================
// STORAGE.JS — Fungsi untuk mengelola localStorage
// ========================

// Kunci penyimpanan di localStorage
const KUNCI_FAVORIT = 'pokedex_favorit';
const KUNCI_TEMA = 'pokedex_tema';

// ========================
// SIMPAN FAVORIT
// ========================

// Fungsi untuk menyimpan pokemon ke daftar favorit
const simpanFavorit = (pokemonId) => {
    try {
        const favorit = getFavorit();
        if (!favorit.includes(pokemonId)) {
            const favoritBaru = [...favorit, pokemonId]; // spread operator untuk menyalin array lama + tambah baru
            localStorage.setItem(KUNCI_FAVORIT, JSON.stringify(favoritBaru));
        }
    } catch (error) {
        console.error('Gagal menyimpan favorit:', error);
    }
};

// ========================
// HAPUS FAVORIT
// ========================

// Fungsi untuk menghapus pokemon dari daftar favorit
const hapusFavorit = (pokemonId) => {
    try {
        const favorit = getFavorit();
        const favoritBaru = [];

        // Gunakan for...of untuk iterasi array
        for (const id of favorit) {
            if (id !== pokemonId) {
                favoritBaru.push(id); // hanya masukkan yang bukan target hapus
            }
        }

        localStorage.setItem(KUNCI_FAVORIT, JSON.stringify(favoritBaru));
    } catch (error) {
        console.error('Gagal menghapus favorit:', error);
    }
};

// ========================
// AMBIL DAFTAR FAVORIT
// ========================

// Fungsi untuk mengambil daftar favorit dari localStorage
const getFavorit = () => {
    try {
        const data = localStorage.getItem(KUNCI_FAVORIT);
        return data ? JSON.parse(data) : []; // kembalikan array kosong jika belum ada
    } catch (error) {
        console.error('Gagal membaca favorit:', error);
        return [];
    }
};

// ========================
// CEK APAKAH POKEMON FAVORIT
// ========================

// Fungsi untuk mengecek apakah pokemon tertentu ada di daftar favorit
const isFavorit = (pokemonId) => {
    try {
        const favorit = getFavorit();
        return favorit.includes(pokemonId); // gunakan .includes() untuk pengecekan
    } catch (error) {
        console.error('Gagal mengecek favorit:', error);
        return false;
    }
};

// ========================
// SIMPAN PREFERENSI TEMA
// ========================

// Fungsi untuk menyimpan preferensi tema (gelap/terang) ke localStorage
const simpanTema = (tema) => {
    try {
        localStorage.setItem(KUNCI_TEMA, tema);
    } catch (error) {
        console.error('Gagal menyimpan tema:', error);
    }
};

// ========================
// AMBIL PREFERENSI TEMA
// ========================

// Fungsi untuk mengambil preferensi tema dari localStorage
const getTema = () => {
    try {
        const tema = localStorage.getItem(KUNCI_TEMA);
        return tema || 'gelap'; // default ke tema gelap jika belum ada
    } catch (error) {
        console.error('Gagal membaca tema:', error);
        return 'gelap';
    }
};

// ========================
// SIMPAN FILTER TIPE AKTIF
// ========================

// Fungsi untuk menyimpan filter tipe yang sedang aktif ke sessionStorage
// Menggunakan sessionStorage agar reset otomatis saat tab ditutup
const simpanFilterTipe = (tipe) => {
    try {
        sessionStorage.setItem('pokedex_filter_tipe', tipe);
    } catch (error) {
        console.error('Gagal menyimpan filter tipe:', error);
    }
};

// ========================
// AMBIL FILTER TIPE AKTIF
// ========================

// Fungsi untuk mengambil filter tipe terakhir dari sessionStorage
// Mengembalikan 'semua' jika belum ada yang tersimpan
const getFilterTipe = () => {
    try {
        return sessionStorage.getItem('pokedex_filter_tipe') || 'semua';
    } catch (error) {
        console.error('Gagal membaca filter tipe:', error);
        return 'semua';
    }
};

// ========================
// EXPORT SEMUA FUNGSI
// ========================

export { simpanFavorit, hapusFavorit, getFavorit, isFavorit, simpanTema, getTema, simpanFilterTipe, getFilterTipe };
