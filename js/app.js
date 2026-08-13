// ========================
// APP.JS — File utama aplikasi PokéDex
// Menginisialisasi dan menghubungkan semua modul
// ========================

// Import fungsi dari modul API
import { fetchPokemonList, fetchPokemonDetail, fetchPokemonByTipe } from './api.js';

// Import fungsi dari modul DOM
import {
    renderPokemonList,
    renderPokemonCard,
    renderPokemonDetail,
    showLoading,
    hideLoading,
    showError,
    initFilterScroll,
    updateKartuFavorit,
} from './dom.js';

// Import fungsi dari modul Storage
import {
    simpanFavorit,
    hapusFavorit,
    getFavorit,
    isFavorit,
    simpanTema,
    getTema,
    simpanFilterTipe,
    getFilterTipe,
} from './storage.js';

// ========================
// STATE APLIKASI
// ========================

// State global untuk menyimpan data yang sudah dimuat
const state = {
    semuaPokemon: [],       // semua pokemon yang sudah di-fetch
    pokemonTampil: [],      // pokemon yang sedang ditampilkan (setelah filter/search)
    filterTipeAktif: 'semua', // tipe yang sedang aktif di filter
    kataPencarian: '',      // kata kunci pencarian saat ini
    sedangMemuat: false,    // flag apakah sedang loading
    isModeFavorit: false,   // flag mode halaman favorit
    halamanSekarang: 1,    // halaman aktif saat ini
    totalHalaman: 10,      // total 500 pokemon / 50 per halaman = 10
    limitPerHalaman: 50,   // jumlah pokemon per halaman
    cacheTipe: {}, // TAMBAHAN: cache hasil fetch per tipe agar tidak fetch ulang
};

// ========================
// REFERENSI ELEMEN DOM
// ========================

// Fungsi untuk mengambil referensi semua elemen DOM yang dibutuhkan
const getElemenDOM = () => ({
    gridPokemon: document.getElementById('grid-pokemon'),
    areaLoading: document.getElementById('area-loading'),
    areaError: document.getElementById('area-error'),
    areaKosong: document.getElementById('area-kosong'),
    inputPencarian: document.getElementById('input-pencarian'),
    filterTipe: document.getElementById('filter-tipe'),
    tombolTema: document.getElementById('tombol-tema'),
    tombolFavorit: document.getElementById('tombol-favorit'),
    jumlahFavorit: document.getElementById('jumlah-favorit'),
    overlayModal: document.getElementById('overlay-modal'),
    modalDetail: document.getElementById('modal-detail'),
    kontenModal: document.getElementById('konten-modal'),
    tombolTutupModal: document.getElementById('tombol-tutup-modal'),
    tombolKategori: document.getElementById('tombol-kategori'),
    sidebarFilter: document.getElementById('sidebar-filter'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    tombolTutupSidebar: document.getElementById('tombol-tutup-sidebar'),
    kontenUtama: document.getElementById('konten-utama'),
    tombolPrevPage: document.getElementById('tombol-prev-page'),
    tombolNextPage: document.getElementById('tombol-next-page'),
    infoPaginasi: document.getElementById('info-paginasi'),
    containerPaginasi: document.getElementById('container-paginasi'),
});

// ========================
// INISIALISASI TEMA
// ========================

// Fungsi untuk menginisialisasi tema dari localStorage
const inisialisasiTema = () => {
    const temaTersimpan = getTema();
    document.documentElement.setAttribute('data-tema', temaTersimpan);
};

// ========================
// TOGGLE TEMA GELAP/TERANG (DIPERBARUI: VIEW TRANSITION API)
// ========================

// Fungsi untuk mengganti tema dengan transisi crossfade halus
// Menggunakan View Transition API jika browser mendukung
const toggleTema = () => {
    const temaSekarang = document.documentElement.getAttribute('data-tema');
    const temaBaru = temaSekarang === 'gelap' ? 'terang' : 'gelap';

    // Jika browser mendukung View Transition API, gunakan crossfade smooth
    if (document.startViewTransition) {
        document.startViewTransition(() => {
            document.documentElement.setAttribute('data-tema', temaBaru);
            simpanTema(temaBaru);
        });
    } else {
        // Fallback untuk browser yang belum mendukung
        document.documentElement.setAttribute('data-tema', temaBaru);
        simpanTema(temaBaru);
    }
};

// ========================
// UPDATE JUMLAH FAVORIT
// ========================

// Fungsi untuk memperbarui badge jumlah favorit di navbar
const updateJumlahFavorit = () => {
    const elemen = getElemenDOM();
    const favorit = getFavorit();
    elemen.jumlahFavorit.textContent = favorit.length;
};

// ========================
// HANDLE KLIK FAVORIT (TANPA RE-RENDER PAGE)
// ========================

// Fungsi yang dipanggil saat tombol favorit di kartu diklik
// Hanya memperbarui satu kartu yang diklik, bukan seluruh halaman
const handleFavoritClick = (pokemonId) => {
    const sedangFavorit = isFavorit(pokemonId);

    if (sedangFavorit) {
        hapusFavorit(pokemonId); // hapus dari localStorage
        updateKartuFavorit(pokemonId, false); // update tampilan kartu → hati kosong
    } else {
        simpanFavorit(pokemonId); // simpan ke localStorage
        updateKartuFavorit(pokemonId, true); // update tampilan kartu → hati penuh
    }

    // Update badge jumlah favorit di navbar
    updateJumlahFavorit();

    // Jika di mode favorit dan pokemon di-unfavorite,
    // hapus kartu tersebut dari tampilan dengan animasi
    if (state.isModeFavorit && sedangFavorit) {
        const kartu = document.querySelector(`[data-id="${pokemonId}"]`);
        if (kartu) {
            kartu.style.transition = 'all 0.3s ease';
            kartu.style.transform = 'scale(0.8)';
            kartu.style.opacity = '0';

            setTimeout(() => {
                kartu.remove();
                // Tampilkan pesan kosong jika tidak ada favorit tersisa
                const elemen = getElemenDOM();
                if (getFavorit().length === 0) {
                    elemen.areaKosong.classList.remove('tersembunyi');
                }
            }, 300);
        }
    }
};

// ========================
// HANDLE KLIK KARTU (DETAIL)
// ========================

// Fungsi yang dipanggil saat kartu pokemon diklik untuk melihat detail
const handleCardClick = (pokemon) => {
    const elemen = getElemenDOM();

    // Render konten detail ke dalam modal
    renderPokemonDetail(pokemon, elemen.kontenModal);

    // Tampilkan modal
    elemen.overlayModal.classList.remove('tersembunyi');
    elemen.overlayModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // cegah scroll di belakang modal
};

// ========================
// TUTUP MODAL DETAIL
// ========================

// Fungsi untuk menutup modal detail pokemon
const tutupModal = () => {
    const elemen = getElemenDOM();
    elemen.overlayModal.classList.add('tersembunyi');
    elemen.overlayModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; // kembalikan scroll
};

// ========================
// FILTER DAN PENCARIAN
// ========================

// Fungsi untuk memfilter pokemon berdasarkan tipe dan kata pencarian
const filterPokemon = () => {
    const { semuaPokemon, filterTipeAktif, kataPencarian, isModeFavorit } = state;
    let hasil = [...semuaPokemon]; // spread operator untuk copy array

    // Jika mode favorit, HANYA tampilkan pokemon favorit
    if (isModeFavorit) {
        const favoritIds = getFavorit();
        hasil = hasil.filter(p => favoritIds.includes(p.id.toString()) || favoritIds.includes(p.id));
    } else {
        // Filter berdasarkan tipe jika bukan "semua"
        if (filterTipeAktif !== 'semua') {
            const hasilFilter = [];
            for (const pokemon of hasil) {
                if (pokemon.types.includes(filterTipeAktif)) {
                    hasilFilter.push(pokemon);
                }
            }
            hasil = hasilFilter;
        }

        // Filter berdasarkan kata pencarian (case-insensitive)
        if (kataPencarian.trim() !== '') {
            const keyword = kataPencarian.toLowerCase();
            const hasilCari = [];
            for (const pokemon of hasil) {
                if (pokemon.name.toLowerCase().includes(keyword)) {
                    hasilCari.push(pokemon);
                }
            }
            hasil = hasilCari;
        }
    }

    state.pokemonTampil = hasil;
    return hasil;
};

// ========================
// RENDER ULANG DAFTAR
// ========================

// Fungsi untuk merender ulang daftar pokemon setelah filter/search berubah
const renderUlangDaftar = () => {
    const elemen = getElemenDOM();
    const hasilFilter = filterPokemon();

    // Sembunyikan area error
    elemen.areaError.classList.add('tersembunyi');

    if (hasilFilter.length === 0) {
        // Tampilkan pesan kosong jika tidak ada hasil
        elemen.gridPokemon.innerHTML = '';
        elemen.areaKosong.classList.remove('tersembunyi');
    } else {
        // Sembunyikan pesan kosong dan render daftar
        elemen.areaKosong.classList.add('tersembunyi');
        renderPokemonList(hasilFilter, elemen.gridPokemon, handleCardClick, handleFavoritClick);
    }
};

// ========================
// HANDLE PENCARIAN
// ========================

// Fungsi yang dipanggil saat user mengetik di kolom pencarian
const handlePencarian = (event) => {
    state.kataPencarian = event.target.value;
    renderUlangDaftar();
};

// ========================
// HANDLE FILTER TIPE (DIPERBARUI: LINTAS HALAMAN)
// ========================

// Fungsi yang dipanggil saat user mengklik chip filter tipe
// Versi baru: jika bukan "semua", fetch SEMUA pokemon dari tipe itu via /type/{tipe}
const handleFilterTipe = async (event) => {
    const target = event.target;

    // Pastikan yang diklik adalah chip tipe
    if (!target.classList.contains('chip-tipe')) {
        return;
    }

    // Jangan proses klik jika sedang memuat
    if (state.sedangMemuat) return;

    const elemen = getElemenDOM();
    const tipeDipilih = target.getAttribute('data-tipe');

    // Jangan fetch ulang jika tipe yang sama diklik lagi
    if (tipeDipilih === state.filterTipeAktif) return;

    // Update state filter
    state.filterTipeAktif = tipeDipilih;
    simpanFilterTipe(tipeDipilih); // simpan ke sessionStorage agar persist saat refresh

    // Update tampilan chip aktif
    const semuaChip = elemen.filterTipe.querySelectorAll('.chip-tipe');
    for (const chip of semuaChip) {
        chip.classList.remove('aktif');
    }
    target.classList.add('aktif');

    // --- MODE "SEMUA": kembali ke paginasi normal ---
    if (tipeDipilih === 'semua') {
        // Tampilkan kembali container paginasi
        if (elemen.containerPaginasi) {
            elemen.containerPaginasi.classList.remove('tersembunyi');
        }
        // Reset ke halaman 1 dan muat ulang
        state.halamanSekarang = 1;
        await muatPokemon();
        return;
    }

    // --- MODE TIPE SPESIFIK: fetch semua pokemon tipe ini ---

    // Sembunyikan paginasi saat mode filter tipe aktif
    if (elemen.containerPaginasi) {
        elemen.containerPaginasi.classList.add('tersembunyi');
    }

    // Jika sudah ada cache untuk tipe ini, gunakan cache
    if (state.cacheTipe[tipeDipilih]) {
        state.semuaPokemon = state.cacheTipe[tipeDipilih];
        state.pokemonTampil = [...state.semuaPokemon];
        renderUlangDaftar();
        return;
    }

    // Belum ada cache — fetch dari API
    state.sedangMemuat = true;
    elemen.inputPencarian.disabled = true;
    elemen.areaError.classList.add('tersembunyi');
    elemen.areaKosong.classList.add('tersembunyi');
    
    // Aktifkan efek blur sebelum fetch tipe
    tampilkanBlurLoading();

    elemen.gridPokemon.innerHTML = '';

    // Tampilkan skeleton loading
    showLoading(elemen.areaLoading, 20); // tampilkan 20 skeleton saat fetch tipe

    const waktuMulai = Date.now();
    const data = await fetchPokemonByTipe(tipeDipilih);

    // Minimum tampil skeleton 600ms
    const waktuBerlalu = Date.now() - waktuMulai;
    if (waktuBerlalu < 600) {
        await new Promise((resolve) => setTimeout(resolve, 600 - waktuBerlalu));
    }

    hideLoading(elemen.areaLoading);

    // Hilangkan efek blur setelah data selesai
    sembunyikanBlurLoading();

    if (data === null) {
        showError(elemen.areaError, `Gagal memuat Pokémon tipe ${tipeDipilih}. Periksa koneksi internet.`, () => handleFilterTipe(event));
        state.sedangMemuat = false;
        elemen.inputPencarian.disabled = false;
        return;
    }

    // Simpan ke cache dan update state
    state.cacheTipe[tipeDipilih] = data;
    state.semuaPokemon = data;
    state.pokemonTampil = [...data];

    renderUlangDaftar();

    state.sedangMemuat = false;
    elemen.inputPencarian.disabled = false;
};

// ========================
// MUAT DATA POKEMON
// ========================

// Fungsi utama untuk memuat data pokemon dari API
const muatPokemon = async () => {
    const elemen = getElemenDOM();

    // Set state loading
    state.sedangMemuat = true;
    elemen.inputPencarian.disabled = true; // nonaktifkan input saat loading

    // Sembunyikan area error dan kosong
    elemen.areaError.classList.add('tersembunyi');
    elemen.areaKosong.classList.add('tersembunyi');
    elemen.gridPokemon.innerHTML = '';

    // Aktifkan efek blur pada grid yang sedang tampil
    tampilkanBlurLoading();

    // Tampilkan skeleton loading
    showLoading(elemen.areaLoading, 150);

    // Catat waktu mulai loading untuk menghitung durasi minimum
    const waktuMulai = Date.now();

    // Fetch data dari API
    const data = await fetchPokemonList(state.limitPerHalaman, state.halamanSekarang);

    // Durasi minimum tampil skeleton: 600ms agar animasi terlihat halus
    const waktuBerlalu = Date.now() - waktuMulai;
    const tundaMinimum = 600;
    if (waktuBerlalu < tundaMinimum) {
        await new Promise((resolve) => setTimeout(resolve, tundaMinimum - waktuBerlalu));
    }

    // Sembunyikan loading setelah durasi minimum terpenuhi
    hideLoading(elemen.areaLoading);

    // Hilangkan efek blur pada grid
    sembunyikanBlurLoading();

    if (data === null) {
        // Tampilkan error jika fetch gagal
        showError(elemen.areaError, 'Gagal memuat data Pokémon. Periksa koneksi internet Anda.', muatPokemon);
        state.sedangMemuat = false;
        elemen.inputPencarian.disabled = false;
        return;
    }

    // Simpan data ke state
    state.semuaPokemon = data;
    state.pokemonTampil = [...data]; // spread untuk copy

    // Render daftar pokemon
    renderPokemonList(data, elemen.gridPokemon, handleCardClick, handleFavoritClick);

    // Update tampilan pagination setelah data dimuat
    updateTampilanPaginasi();

    // Scroll ke atas setiap ganti halaman
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update state
    state.sedangMemuat = false;
    elemen.inputPencarian.disabled = false; // aktifkan kembali input
};

// ========================
// UPDATE TAMPILAN PAGINASI
// ========================

// Fungsi untuk memperbarui info halaman dan status tombol prev/next
const updateTampilanPaginasi = () => {
    const elemen = getElemenDOM();
    const { halamanSekarang, totalHalaman } = state;

    // Update teks info halaman
    if (elemen.infoPaginasi) {
        elemen.infoPaginasi.textContent = `Halaman ${halamanSekarang} dari ${totalHalaman}`;
    }

    // Nonaktifkan tombol prev jika di halaman pertama
    if (elemen.tombolPrevPage) {
        elemen.tombolPrevPage.disabled = halamanSekarang <= 1;
        elemen.tombolPrevPage.setAttribute('aria-disabled', halamanSekarang <= 1);
    }

    // Nonaktifkan tombol next jika di halaman terakhir
    if (elemen.tombolNextPage) {
        elemen.tombolNextPage.disabled = halamanSekarang >= totalHalaman;
        elemen.tombolNextPage.setAttribute('aria-disabled', halamanSekarang >= totalHalaman);
    }

    // Tampilkan container paginasi
    if (elemen.containerPaginasi) {
        elemen.containerPaginasi.classList.remove('tersembunyi');
    }
};

// ========================
// TAMPILKAN BLUR LOADING OVERLAY
// ========================

// Fungsi untuk mengaktifkan efek blur pada grid dan menampilkan overlay Pokéball
// Dipanggil sebelum fetch data baru dimulai
const tampilkanBlurLoading = () => {
    const grid = document.getElementById('grid-pokemon');
    const overlay = document.getElementById('loading-overlay');

    if (grid) grid.classList.add('grid-sedang-blur');
    if (overlay) {
        overlay.classList.remove('tersembunyi');
        // Paksa reflow agar transisi opacity berjalan
        overlay.offsetHeight;
        overlay.classList.add('aktif');
    }
};

// ========================
// SEMBUNYIKAN BLUR LOADING OVERLAY
// ========================

// Fungsi untuk menonaktifkan efek blur dan menyembunyikan overlay Pokéball
// Dipanggil setelah data baru selesai dirender
const sembunyikanBlurLoading = () => {
    const grid = document.getElementById('grid-pokemon');
    const overlay = document.getElementById('loading-overlay');

    if (grid) grid.classList.remove('grid-sedang-blur');
    if (overlay) {
        overlay.classList.remove('aktif');
        // Tunggu transisi opacity selesai sebelum benar-benar sembunyi
        setTimeout(() => {
            overlay.classList.add('tersembunyi');
        }, 300); // 300ms sesuai durasi transisi CSS
    }
};

// ========================
// HANDLE NEXT PAGE
// ========================

// Fungsi untuk pindah ke halaman berikutnya
const handleNextPage = async () => {
    if (state.halamanSekarang >= state.totalHalaman || state.sedangMemuat) return;
    state.halamanSekarang++;
    await muatPokemon();
};

// ========================
// HANDLE PREV PAGE
// ========================

// Fungsi untuk pindah ke halaman sebelumnya
const handlePrevPage = async () => {
    if (state.halamanSekarang <= 1 || state.sedangMemuat) return;
    state.halamanSekarang--;
    await muatPokemon();
};

// ========================
// TOGGLE SIDEBAR KATEGORI (OPTION 1 DRAWER)
// ========================

// Fungsi untuk membuka / menutup sidebar filter kategori (Slide-in Drawer)
const toggleSidebarKategori = (buka = null) => {
    const elemen = getElemenDOM();
    if (!elemen.sidebarFilter) return;

    const sedangAktif = elemen.sidebarFilter.classList.contains('aktif');
    const harusBuka = buka !== null ? buka : !sedangAktif;

    if (harusBuka) {
        elemen.sidebarFilter.classList.add('aktif');
        if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.classList.add('aktif');
        if (elemen.tombolKategori) elemen.tombolKategori.classList.add('aktif');
        document.body.style.overflow = 'hidden'; // cegah scroll saat drawer melayang terbuka
    } else {
        elemen.sidebarFilter.classList.remove('aktif');
        if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.classList.remove('aktif');
        if (elemen.tombolKategori) elemen.tombolKategori.classList.remove('aktif');
        document.body.style.overflow = ''; // kembalikan scroll
    }
};

// ========================
// TOGGLE MODE FAVORIT
// ========================

const toggleModeFavorit = (paksaAktif = null) => {
    const elemen = getElemenDOM();
    const heroSection = document.getElementById('hero-section');
    const kategoriContainer = document.querySelector('.kategori-container');
    const logoDex = document.querySelector('.navbar__title');

    state.isModeFavorit = paksaAktif !== null ? paksaAktif : !state.isModeFavorit;

    if (state.isModeFavorit) {
        // Masuk mode favorit: Sembunyikan hero & kategori
        if (heroSection) heroSection.classList.add('tersembunyi');
        if (kategoriContainer) kategoriContainer.classList.add('tersembunyi');
        
        elemen.tombolFavorit.style.color = 'var(--warna-utama)';
        elemen.inputPencarian.value = '';
        state.kataPencarian = '';
        state.filterTipeAktif = 'semua';
        logoDex.style.cursor = 'pointer';

        // Reset class aktif pada kategori
        const semuaChip = elemen.filterTipe.querySelectorAll('.chip-tipe');
        for (const chip of semuaChip) {
            chip.classList.remove('aktif');
            if(chip.getAttribute('data-tipe') === 'semua') chip.classList.add('aktif');
        }
    } else {
        // Keluar mode favorit: Munculkan kembali hero & kategori
        if (heroSection) heroSection.classList.remove('tersembunyi');
        if (kategoriContainer) kategoriContainer.classList.remove('tersembunyi');
        
        elemen.tombolFavorit.style.color = '';
        logoDex.style.cursor = 'default';
    }

    renderUlangDaftar();
};

// ========================
// SETUP EVENT LISTENERS
// ========================

// Fungsi untuk memasang semua event listener
const setupEventListeners = () => {
    const elemen = getElemenDOM();

    // Event: toggle sidebar kategori dari navbar, tombol X, dan backdrop
    if (elemen.tombolKategori) elemen.tombolKategori.addEventListener('click', () => toggleSidebarKategori());
    if (elemen.tombolTutupSidebar) elemen.tombolTutupSidebar.addEventListener('click', () => toggleSidebarKategori(false));
    if (elemen.sidebarBackdrop) elemen.sidebarBackdrop.addEventListener('click', () => toggleSidebarKategori(false));

    // Event: masuk/keluar mode favorit
    elemen.tombolFavorit.addEventListener('click', () => toggleModeFavorit());
    
    // Event: klik logo untuk kembali ke beranda
    const logoDex = document.querySelector('.navbar__title');
    if (logoDex) {
        logoDex.addEventListener('click', () => {
            if (state.isModeFavorit) toggleModeFavorit(false);
        });
    }

    // Event: ketik di kolom pencarian
    elemen.inputPencarian.addEventListener('input', handlePencarian);

    // Event: klik chip filter tipe (delegasi event)
    elemen.filterTipe.addEventListener('click', handleFilterTipe);

    // Event: toggle tema gelap/terang
    elemen.tombolTema.addEventListener('click', toggleTema);

    // Event: tutup modal dengan tombol X
    elemen.tombolTutupModal.addEventListener('click', tutupModal);

    // Event: tutup modal dengan klik overlay (di luar modal)
    elemen.overlayModal.addEventListener('click', (e) => {
        if (e.target === elemen.overlayModal) {
            tutupModal(); // tutup hanya jika klik di overlay, bukan di modal
        }
    });

    // Event: tombol navigasi halaman
    if (elemen.tombolNextPage) elemen.tombolNextPage.addEventListener('click', handleNextPage);
    if (elemen.tombolPrevPage) elemen.tombolPrevPage.addEventListener('click', handlePrevPage);

    // Event: tutup modal & sidebar dengan tombol Escape

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const overlay = document.getElementById('overlay-modal');
            if (overlay && !overlay.classList.contains('tersembunyi')) {
                tutupModal();
            }
            const sidebar = document.getElementById('sidebar-filter');
            if (sidebar && sidebar.classList.contains('aktif')) {
                toggleSidebarKategori(false);
            }
        }
    });
};

// ========================
// HANDLE FILTER TIPE BY NAMA (HELPER UNTUK RESTORE)
// ========================

// Fungsi helper untuk fetch pokemon berdasarkan nama tipe secara langsung
// Digunakan saat restore filter dari sessionStorage (tanpa event klik)
const handleFilterTipeByNama = async (tipe) => {
    const elemen = getElemenDOM();

    // Jika sudah ada cache, gunakan cache
    if (state.cacheTipe[tipe]) {
        state.semuaPokemon = state.cacheTipe[tipe];
        state.pokemonTampil = [...state.semuaPokemon];
        renderUlangDaftar();
        return;
    }

    // Belum ada cache — fetch dari API
    state.sedangMemuat = true;
    elemen.inputPencarian.disabled = true;
    elemen.areaError.classList.add('tersembunyi');
    elemen.areaKosong.classList.add('tersembunyi');
    elemen.gridPokemon.innerHTML = '';

    showLoading(elemen.areaLoading, 20);

    const waktuMulai = Date.now();
    const data = await fetchPokemonByTipe(tipe);

    const waktuBerlalu = Date.now() - waktuMulai;
    if (waktuBerlalu < 600) {
        await new Promise((resolve) => setTimeout(resolve, 600 - waktuBerlalu));
    }

    hideLoading(elemen.areaLoading);

    if (data === null) {
        showError(elemen.areaError, `Gagal memuat Pokémon tipe ${tipe}. Periksa koneksi internet.`, () => handleFilterTipeByNama(tipe));
        state.sedangMemuat = false;
        elemen.inputPencarian.disabled = false;
        return;
    }

    state.cacheTipe[tipe] = data;
    state.semuaPokemon = data;
    state.pokemonTampil = [...data];

    renderUlangDaftar();

    state.sedangMemuat = false;
    elemen.inputPencarian.disabled = false;
};

// ========================
// INISIALISASI APLIKASI
// ========================

// Fungsi utama untuk memulai aplikasi
const initApp = async () => {
    // 1. Muat preferensi tema dari localStorage
    inisialisasiTema();

    // 2. Update badge jumlah favorit
    updateJumlahFavorit();

    // 3. Pasang semua event listener & scroll filter
    setupEventListeners();
    initFilterScroll();

    // 4. Restore filter tipe terakhir dari sessionStorage (jika ada)
    const filterTersimpan = getFilterTipe();
    if (filterTersimpan !== 'semua') {
        // Update state filter
        state.filterTipeAktif = filterTersimpan;

        // Update tampilan chip aktif sesuai filter tersimpan
        const elemen = getElemenDOM();
        const semuaChip = elemen.filterTipe.querySelectorAll('.chip-tipe');
        for (const chip of semuaChip) {
            chip.classList.remove('aktif');
            if (chip.getAttribute('data-tipe') === filterTersimpan) {
                chip.classList.add('aktif');
            }
        }

        // Sembunyikan paginasi karena mode filter aktif
        if (elemen.containerPaginasi) {
            elemen.containerPaginasi.classList.add('tersembunyi');
        }

        // Fetch pokemon berdasarkan tipe yang tersimpan
        await handleFilterTipeByNama(filterTersimpan);
    } else {
        // 4. Muat data pokemon dari API (normal)
        await muatPokemon();
    }
};

// ========================
// JALANKAN APLIKASI
// ========================

// Tunggu DOM selesai dimuat, lalu inisialisasi aplikasi
document.addEventListener('DOMContentLoaded', initApp);
