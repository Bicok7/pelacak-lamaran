import { describe, expect, it } from 'vitest';
import { extractSkills, prioritizeJobSkills, scoreMatch } from '@/lib/match/score';

describe('extractSkills', () => {
  it('mengenali alias dan nama resmi', () => {
    const found = extractSkills('Pengalaman dengan ReactJS, node js, Postgres, dan k8s.');
    expect([...found].sort()).toEqual(['kubernetes', 'nodejs', 'postgresql', 'react']);
  });

  it('alias yang lebih panjang tidak ikut menghitung alias pendek di dalamnya', () => {
    expect([...extractSkills('Membangun aplikasi dengan React Native')]).toEqual(['react-native']);
    expect([...extractSkills('Spring Boot microservice')].sort()).toEqual(['microservices', 'spring']);
  });

  it('tidak salah tangkap kata yang mirip', () => {
    expect(extractSkills('JavaScript developer').has('java')).toBe(false);
    expect(extractSkills('Data disimpan di PostgreSQL').has('sql')).toBe(false);
    expect(extractSkills('Komunikasi yang excellent').has('excel')).toBe(false);
    expect(extractSkills('Kirim lewat JNE Express').has('express')).toBe(false);
    // Developer frontend juga "membangun dashboard"; itu bukan berarti paham visualisasi data.
    expect(extractSkills('Membangun dashboard penjualan dengan React').has('data-visualization')).toBe(false);
    expect(extractSkills('Golang dan Rust').has('golang')).toBe(true);
  });

  it('menangani skill yang mengandung simbol', () => {
    const found = extractSkills('Menguasai C#, C++, dan ASP.NET Core; CI/CD dengan GitHub Actions');
    // "GitHub Actions" utuh dibaca sebagai CI/CD, tidak dipecah jadi Git juga.
    expect([...found].sort()).toEqual(['ci-cd', 'cpp', 'csharp', 'dotnet']);
  });

  it('tidak membaca huruf tunggal sebagai bahasa pemrograman', () => {
    expect(extractSkills('Rumah di Jl. R. Suprapto, blok C').size).toBe(0);
  });
});

describe('prioritizeJobSkills', () => {
  const jd = `Tanggung jawab:
- Membangun API dengan Node.js
Kualifikasi:
- Menguasai TypeScript dan React
- Paham PostgreSQL
Nilai tambah:
- Pengalaman dengan Docker
- Pernah pakai React Native`;

  it('memberi prioritas sesuai bagian tempat skill muncul', () => {
    const p = prioritizeJobSkills(jd);
    expect(p.get('nodejs')).toBe('umum');
    expect(p.get('typescript')).toBe('wajib');
    expect(p.get('postgresql')).toBe('wajib');
    expect(p.get('docker')).toBe('tambahan');
    expect(p.get('react-native')).toBe('tambahan');
  });

  it('kata "diutamakan" di tengah kalimat menurunkan prioritas baris itu saja', () => {
    const p = prioritizeJobSkills('Kualifikasi:\n- Menguasai Python\n- Diutamakan yang paham Airflow');
    expect(p.get('python')).toBe('wajib');
    expect(p.get('airflow')).toBe('tambahan');
  });

  it('skill yang muncul di beberapa bagian memakai prioritas tertinggi', () => {
    const p = prioritizeJobSkills('Nilai tambah:\n- Docker\nKualifikasi:\n- Docker dan Linux');
    expect(p.get('docker')).toBe('wajib');
  });
});

describe('scoreMatch', () => {
  const jd = `Kualifikasi:
- TypeScript, React, Next.js
- REST API
Nilai tambah:
- Docker`;

  it('skor penuh kalau semua skill ada di CV', () => {
    const r = scoreMatch('Saya memakai TypeScript, React, Next.js, REST API, dan Docker.', jd);
    expect(r).toMatchObject({ status: 'ok', score: 100, level: 'tinggi', missing: [] });
  });

  it('skill wajib yang hilang menurunkan skor lebih banyak dari skill tambahan', () => {
    const tanpaDocker = scoreMatch('TypeScript, React, Next.js, REST API', jd);
    const tanpaReact = scoreMatch('TypeScript, Next.js, REST API, Docker', jd);
    if (tanpaDocker.status !== 'ok' || tanpaReact.status !== 'ok') throw new Error('harus ok');
    // Total bobot 4 x 3 + 1 = 13.
    expect(tanpaDocker.score).toBe(Math.round((12 / 13) * 100));
    expect(tanpaReact.score).toBe(Math.round((10 / 13) * 100));
    expect(tanpaReact.missing).toEqual([{ id: 'react', label: 'React', priority: 'wajib' }]);
  });

  it('mencatat skill CV yang tidak diminta', () => {
    const r = scoreMatch('TypeScript React Python Figma', jd);
    if (r.status !== 'ok') throw new Error('harus ok');
    expect(r.extra).toEqual(['Figma', 'Python']);
  });

  it('menolak menilai kalau deskripsi lowongan terlalu sedikit skill', () => {
    const r = scoreMatch('TypeScript', 'Dicari staf yang rajin dan jujur. Paham Excel.');
    expect(r).toMatchObject({ status: 'kurang-data', jobSkillCount: 1 });
  });

  it('"A atau B" cukup dipenuhi salah satunya', () => {
    const jdAlt = `Kualifikasi:
- Golang atau Java
- PostgreSQL
- Docker`;
    const r = scoreMatch('Java, PostgreSQL, Docker', jdAlt);
    expect(r).toMatchObject({ status: 'ok', score: 100 });
    const none = scoreMatch('PostgreSQL, Docker', jdAlt);
    if (none.status !== 'ok') throw new Error('harus ok');
    expect(none.missing).toEqual([{ id: 'golang|java', label: 'Golang atau Java', priority: 'wajib' }]);
  });

  it('level mengikuti ambang 70 dan 45', () => {
    const jd4 = 'Kualifikasi:\nPython, SQL, Tableau, Statistik';
    const levels = ['Python SQL Tableau', 'Python SQL', 'Python', ''].map((cv) => {
      const r = scoreMatch(cv, jd4);
      return r.status === 'ok' ? `${r.score}:${r.level}` : r.status;
    });
    expect(levels).toEqual(['75:tinggi', '50:sedang', '25:rendah', '0:rendah']);
  });
});
