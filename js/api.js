// ========================
// API.JS — Fungsi untuk berkomunikasi dengan PokeAPI
// ========================

// URL dasar PokeAPI
const BASE_URL = 'https://pokeapi.co/api/v2';

// ========================
// FETCH DAFTAR POKEMON
// ========================

// Fungsi untuk mengambil daftar pokemon dari API
// Mengembalikan array berisi data detail setiap pokemon
const fetchPokemonList = async (limit = 50, page = 1) => {
    try {
        // Ambil daftar nama dan URL pokemon
        const offset = (page - 1) * limit; // hitung offset dari nomor halaman
        const response = await fetch(`${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const { results } = data; // destructuring hasil API

        // Ambil detail setiap pokemon secara paralel
        const detailPromises = results.map(({ url }) => fetch(url).then((res) => res.json()));
        const pokemonList = await Promise.all(detailPromises);

        // Ekstrak data yang diperlukan dari setiap pokemon
        const hasilAkhir = pokemonList.map((pokemon) => {
            const { id, name, types, sprites, stats, height, weight, abilities } = pokemon;

            return {
                id,
                name,
                types: types.map(({ type }) => type.name),
                image: sprites.other['official-artwork'].front_default,
                stats: stats.map(({ base_stat, stat }) => ({
                    name: stat.name,
                    value: base_stat,
                })),
                height, // dalam desimeter
                weight, // dalam hektogram
                abilities: abilities.map(({ ability, is_hidden }) => ({
                    name: ability.name,
                    isHidden: is_hidden,
                })),
            };
        });

        return hasilAkhir;
    } catch (error) {
        console.error('Gagal mengambil daftar pokemon:', error);
        return null; // kembalikan null jika gagal
    }
};

// ========================
// FETCH DETAIL POKEMON
// ========================

// Fungsi untuk mengambil detail satu pokemon berdasarkan nama atau ID
const fetchPokemonDetail = async (namaAtauId) => {
    try {
        const response = await fetch(`${BASE_URL}/pokemon/${namaAtauId}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const pokemon = await response.json();
        const { id, name, types, sprites, stats, height, weight, abilities } = pokemon;

        // Kembalikan objek pokemon yang sudah dibersihkan
        return {
            id,
            name,
            types: types.map(({ type }) => type.name),
            image: sprites.other['official-artwork'].front_default,
            stats: stats.map(({ base_stat, stat }) => ({
                name: stat.name,
                value: base_stat,
            })),
            height,
            weight,
            abilities: abilities.map(({ ability, is_hidden }) => ({
                name: ability.name,
                isHidden: is_hidden,
            })),
        };
    } catch (error) {
        console.error(`Gagal mengambil detail pokemon "${namaAtauId}":`, error);
        return null; // kembalikan null jika gagal
    }
};

// ========================
// FETCH POKEMON BERDASARKAN TIPE (SEMUA HALAMAN)
// ========================

// Fungsi untuk mengambil SEMUA pokemon dari satu tipe tertentu
// Menggunakan endpoint /type/{tipe} yang mengembalikan seluruh database
const fetchPokemonByTipe = async (tipe) => {
    try {
        // Ambil daftar semua pokemon dari tipe ini
        const responseTipe = await fetch(`${BASE_URL}/type/${tipe}`);

        if (!responseTipe.ok) {
            throw new Error(`HTTP error! status: ${responseTipe.status}`);
        }

        const dataTipe = await responseTipe.json();

        // Ekstrak URL detail setiap pokemon dari respons tipe
        // Field yang benar adalah dataTipe.pokemon → array of { pokemon: { name, url } }
        const daftarUrl = dataTipe.pokemon.map(({ pokemon }) => pokemon.url);

        // Ambil detail semua pokemon secara paralel
        const detailPromises = daftarUrl.map((url) => fetch(url).then((res) => res.json()));
        const pokemonList = await Promise.all(detailPromises);

        // Bentuk ulang data sama persis seperti format fetchPokemonList
        const hasilAkhir = pokemonList.map((pokemon) => {
            const { id, name, types, sprites, stats, height, weight, abilities } = pokemon;

            return {
                id,
                name,
                types: types.map(({ type }) => type.name),
                image: sprites.other['official-artwork'].front_default,
                stats: stats.map(({ base_stat, stat }) => ({
                    name: stat.name,
                    value: base_stat,
                })),
                height,
                weight,
                abilities: abilities.map(({ ability, is_hidden }) => ({
                    name: ability.name,
                    isHidden: is_hidden,
                })),
            };
        });

        return hasilAkhir;
    } catch (error) {
        console.error(`Gagal mengambil pokemon bertipe "${tipe}":`, error);
        return null;
    }
};

// ========================
// EXPORT SEMUA FUNGSI
// ========================

export { fetchPokemonList, fetchPokemonDetail, fetchPokemonByTipe };
