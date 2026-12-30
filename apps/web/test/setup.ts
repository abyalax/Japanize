import { configure } from '@testing-library/dom';

// layar dimuat lazy: saat semua paket diuji paralel, import pertama bisa lebih dari 1 detik (default findBy*)
configure({ asyncUtilTimeout: 5000 });
