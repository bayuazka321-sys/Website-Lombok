/* JavaScript Website Wisata Lombok: menu aktif + fungsi tombol formulir */
document.addEventListener('DOMContentLoaded', function () {

    /* 1. Tandai menu halaman yang sedang dibuka */
    var halaman = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.sidebar ul a').forEach(function (a) {
        if (a.getAttribute('href') === halaman) a.classList.add('active');
    });

    /* 2. Formulir pemesanan */
    var form = document.getElementById('formPesan');
    if (!form) return;
    form.noValidate = true;
    var el = form.elements;

    /* --- Cari destinasi: saran + pilih paket otomatis --- */
    var destinasi = {
        'Gili Trawangan': 'gili', 'Pantai Tanjung Aan': 'gili', 'Pantai Pink': 'gili',
        'Gunung Rinjani': 'rinjani', 'Air Terjun Sendang Gile': 'rinjani',
        'Ayam Taliwang': 'kuliner', 'Plecing Kangkung': 'kuliner', 'Sate Rembiga': 'kuliner'
    };
    var dl = document.createElement('datalist');
    dl.id = 'daftarDestinasi';
    Object.keys(destinasi).forEach(function (n) {
        var o = document.createElement('option');
        o.value = n;
        dl.appendChild(o);
    });
    document.body.appendChild(dl);
    el.gsearch.setAttribute('list', 'daftarDestinasi');

    var hint = document.createElement('span');
    hint.className = 'hint';
    el.gsearch.parentNode.appendChild(hint);

    function cariDestinasi() {
        var q = el.gsearch.value.trim().toLowerCase();
        hint.textContent = '';
        if (!q) return;
        var cocok = Object.keys(destinasi).filter(function (n) {
            return n.toLowerCase().indexOf(q) !== -1;
        })[0];
        if (cocok) {
            el.paket.value = destinasi[cocok];
            hint.textContent = cocok + ' ditemukan. Paket dipilih: ' + el.paket.options[el.paket.selectedIndex].text + '.';
        } else {
            hint.textContent = 'Destinasi tidak ditemukan. Pilih paket secara manual.';
        }
    }
    el.gsearch.addEventListener('change', cariDestinasi);
    el.gsearch.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); cariDestinasi(); }
    });

    /* --- Tanggal berangkat: hanya angka & pindah kolom otomatis --- */
    [['tanggal', 2, 'bulan'], ['bulan', 2, 'tahun'], ['tahun', 4, null]].forEach(function (c) {
        var f = el[c[0]];
        f.maxLength = c[1];
        f.setAttribute('inputmode', 'numeric');
        f.addEventListener('input', function () {
            f.value = f.value.replace(/\D/g, '');
            if (c[2] && f.value.length === c[1]) el[c[2]].focus();
        });
    });

    /* Waktu tiba tidak boleh di masa lalu */
    var sekarang = new Date();
    sekarang.setMinutes(sekarang.getMinutes() - sekarang.getTimezoneOffset());
    el.datetime.min = sekarang.toISOString().slice(0, 16);

    /* --- Area pesan --- */
    var kotak = document.createElement('div');
    kotak.id = 'hasil';
    form.parentNode.appendChild(kotak);

    function bersihkan() {
        kotak.innerHTML = '';
        kotak.className = '';
        form.querySelectorAll('.error').forEach(function (x) { x.classList.remove('error'); });
    }

    function terpilih(nama) {
        var v = form.querySelector('input[name="' + nama + '"]:checked');
        return v ? v.value : '';
    }

    /* --- Tombol Kirim Pesanan --- */
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        bersihkan();
        var err = [];
        function salah(field, teks) {
            err.push(teks);
            if (field && field.classList) field.classList.add('error');
        }

        var nama = el.nama.value.trim();
        var email = el.email.value.trim();
        if (nama.length < 3) salah(el.nama, 'Nama pemesan minimal 3 karakter.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) salah(el.email, 'Format email belum benar.');

        var d = +el.tanggal.value, m = +el.bulan.value, y = +el.tahun.value;
        var tglBerangkat = new Date(y, m - 1, d);
        var hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
        var valid = el.tahun.value.length === 4 && tglBerangkat.getFullYear() === y &&
                    tglBerangkat.getMonth() === m - 1 && tglBerangkat.getDate() === d;
        if (!valid) {
            salah(el.tanggal, 'Tanggal berangkat tidak valid (isi DD / MM / YYYY).');
            el.bulan.classList.add('error'); el.tahun.classList.add('error');
        } else if (tglBerangkat < hariIni) {
            salah(el.tanggal, 'Tanggal berangkat tidak boleh sudah lewat.');
            el.bulan.classList.add('error'); el.tahun.classList.add('error');
        }

        if (!el.datetime.value) {
            salah(el.datetime, 'Tanggal dan waktu tiba belum diisi.');
        } else if (valid && new Date(el.datetime.value) < tglBerangkat) {
            salah(el.datetime, 'Waktu tiba tidak boleh sebelum tanggal berangkat.');
        }

        var jk = terpilih('jkel');
        if (!jk) salah(null, 'Jenis kelamin belum dipilih.');

        if (err.length) {
            kotak.className = 'pesan error';
            var h = document.createElement('h4');
            h.textContent = 'Mohon periksa kembali:';
            var ul = document.createElement('ul');
            err.forEach(function (t) {
                var li = document.createElement('li');
                li.textContent = t;
                ul.appendChild(li);
            });
            kotak.appendChild(h);
            kotak.appendChild(ul);
            kotak.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        var fasilitas = Array.prototype.map.call(
            form.querySelectorAll('input[name="fasilitas"]:checked'),
            function (c) { return c.parentNode.textContent.trim() || c.value; }
        );
        var baris = [
            ['Nama', nama],
            ['Email', email],
            ['Paket', el.paket.options[el.paket.selectedIndex].text],
            ['Berangkat', tglBerangkat.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })],
            ['Tiba', new Date(el.datetime.value).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })],
            ['Jenis kelamin', jk],
            ['Fasilitas', fasilitas.length ? fasilitas.join(', ') : 'Tidak ada'],
            ['Catatan', el.catatan.value.trim() || '-']
        ];
        form.reset(); /* kosongkan form dulu, lalu tampilkan ringkasan */
        kotak.className = 'pesan sukses';
        var jud = document.createElement('h4');
        jud.textContent = 'Pesanan berhasil dikirim. Terima kasih, ' + nama + '!';
        var tb = document.createElement('table');
        baris.forEach(function (b) {
            var tr = tb.insertRow();
            var a = tr.insertCell(); a.textContent = b[0]; a.style.fontWeight = '700';
            tr.insertCell().textContent = b[1];
        });
        kotak.appendChild(jud);
        kotak.appendChild(tb);
        kotak.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    /* --- Tombol Batal --- */
    form.addEventListener('reset', function () {
        bersihkan();
        hint.textContent = '';
    });
});
