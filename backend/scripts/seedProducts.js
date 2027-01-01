const fs = require('fs')
const path = require('path')
const { randomUUID } = require('crypto')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

const db = require('../src/database')

const repositoryRoot = path.resolve(__dirname, '..', '..')
const products = [
    {
        name: 'ASUS TUF Gaming GeForce RTX 5070 OC 12GB',
        type: 'VGA',
        price: 23990000,
        countInStock: 6,
        rating: 4.8,
        discount: 3,
        description: 'GPU NVIDIA Blackwell, 12GB GDDR7, hỗ trợ DLSS 4 và ray tracing.',
        illustration: 'gpu',
        color: '#50b8ff',
    },
    {
        name: 'MSI GeForce RTX 4060 Ti Ventus 2X 8GB',
        type: 'VGA',
        price: 13490000,
        countInStock: 8,
        rating: 4.7,
        discount: 5,
        description: 'Card đồ họa 8GB GDDR6, thiết kế 2 quạt, phù hợp chơi game 1440p.',
        illustration: 'gpu',
        color: '#8c7bff',
    },
    {
        name: 'Sapphire Pulse Radeon RX 7800 XT 16GB',
        type: 'VGA',
        price: 16990000,
        countInStock: 5,
        rating: 4.8,
        discount: 0,
        description: 'GPU AMD RDNA 3 với 16GB GDDR6, phù hợp chơi game độ phân giải cao.',
        illustration: 'gpu',
        color: '#ff6f91',
    },
    {
        name: 'Intel Core Ultra 9 285K',
        type: 'CPU',
        price: 18990000,
        countInStock: 4,
        rating: 4.9,
        discount: 2,
        description: 'CPU desktop Intel Core Ultra 9 mở khóa hệ số nhân, socket LGA1851.',
        illustration: 'cpu',
        color: '#48c6ef',
        localImage: 'cpu_ultra9.webp',
    },
    {
        name: 'AMD Ryzen 7 9800X3D',
        type: 'CPU',
        price: 15990000,
        countInStock: 5,
        rating: 4.9,
        discount: 0,
        description: 'CPU 8 nhân 16 luồng, công nghệ 3D V-Cache, socket AM5.',
        illustration: 'cpu',
        color: '#ff7b54',
    },
    {
        name: 'AMD Ryzen 5 9600X',
        type: 'CPU',
        price: 8490000,
        countInStock: 9,
        rating: 4.7,
        discount: 4,
        description: 'CPU 6 nhân 12 luồng kiến trúc Zen 5, tiết kiệm điện, socket AM5.',
        illustration: 'cpu',
        color: '#ffa94d',
    },
    {
        name: 'Kingston Fury Beast DDR5 32GB 6000MT/s',
        type: 'RAM',
        price: 2490000,
        countInStock: 12,
        rating: 4.8,
        discount: 5,
        description: 'Bộ nhớ DDR5 32GB (2x16GB), tốc độ 6000MT/s, tản nhiệt nhôm.',
        illustration: 'ram',
        color: '#8d7bff',
    },
    {
        name: 'ASUS TUF Gaming B850-PLUS WiFi',
        type: 'Mainboard',
        price: 6490000,
        countInStock: 6,
        rating: 4.7,
        discount: 0,
        description: 'Bo mạch chủ ATX socket AM5, Wi-Fi tích hợp, hỗ trợ DDR5.',
        illustration: 'motherboard',
        color: '#56d6a7',
    },
    {
        name: 'Samsung 990 PRO NVMe 2TB',
        type: 'SSD',
        price: 4390000,
        countInStock: 10,
        rating: 4.9,
        discount: 6,
        description: 'SSD M.2 NVMe PCIe 4.0 dung lượng 2TB, phù hợp nâng cấp PC và laptop.',
        illustration: 'ssd',
        color: '#5b9dff',
    },
    {
        name: 'Samsung Odyssey OLED G8 34 inch',
        type: 'Monitor',
        price: 21990000,
        countInStock: 3,
        rating: 4.8,
        discount: 0,
        description: 'Màn hình gaming OLED cong 34 inch, độ phân giải ultrawide, tần số quét cao.',
        illustration: 'monitor',
        color: '#f16bff',
        localImage: 'samsung_monitor.webp',
    },
]

const escapeXml = (value) => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
}[character]))

const productIllustration = ({ name, type, illustration, color }) => {
    const art = {
        gpu: `
            <rect x="125" y="150" width="550" height="210" rx="28" fill="#151c2c" stroke="${color}" stroke-width="8"/>
            <rect x="165" y="180" width="450" height="145" rx="16" fill="#232d43"/>
            <circle cx="285" cy="252" r="54" fill="#111827" stroke="${color}" stroke-width="8"/>
            <circle cx="465" cy="252" r="54" fill="#111827" stroke="${color}" stroke-width="8"/>
            <circle cx="285" cy="252" r="10" fill="${color}"/>
            <circle cx="465" cy="252" r="10" fill="${color}"/>
            <path d="M622 208h36v88h-36" fill="#111827" stroke="${color}" stroke-width="6"/>
            <path d="M210 370v22m28-22v22m28-22v22m28-22v22m28-22v22m28-22v22m28-22v22m28-22v22" stroke="#f4c96b" stroke-width="7"/>
        `,
        cpu: `
            <rect x="210" y="115" width="340" height="280" rx="32" fill="#151c2c" stroke="${color}" stroke-width="9"/>
            <rect x="270" y="175" width="220" height="160" rx="20" fill="#26344c" stroke="#a8b9d1" stroke-width="4"/>
            <text x="380" y="244" fill="#fff" font-size="30" text-anchor="middle" font-weight="700">CPU</text>
            <text x="380" y="286" fill="${color}" font-size="24" text-anchor="middle" font-weight="700">AM5 / LGA</text>
            <path d="M245 92v23m45-23v23m45-23v23m45-23v23m45-23v23m45-23v23m45-23v23M245 395v23m45-23v23m45-23v23m45-23v23m45-23v23m45-23v23m45-23v23M188 150h22m-22 45h22m-22 45h22m-22 45h22m-22 45h22m340-180h22m-22 45h22m-22 45h22m-22 45h22m-22 45h22" stroke="#f4c96b" stroke-width="7"/>
        `,
        ram: `
            <g transform="rotate(-7 400 255)">
                <rect x="150" y="185" width="500" height="105" rx="14" fill="#182337" stroke="${color}" stroke-width="7"/>
                <rect x="185" y="205" width="80" height="65" rx="8" fill="#2b3a53"/>
                <rect x="280" y="205" width="80" height="65" rx="8" fill="#2b3a53"/>
                <rect x="375" y="205" width="80" height="65" rx="8" fill="#2b3a53"/>
                <rect x="470" y="205" width="80" height="65" rx="8" fill="#2b3a53"/>
                <path d="M190 292v24m45-24v24m45-24v24m45-24v24m45-24v24m45-24v24m45-24v24m45-24v24m45-24v24" stroke="#f4c96b" stroke-width="7"/>
            </g>
        `,
        motherboard: `
            <rect x="235" y="105" width="340" height="310" rx="24" fill="#182337" stroke="${color}" stroke-width="8"/>
            <rect x="275" y="145" width="115" height="115" rx="12" fill="#27364d" stroke="#a8b9d1" stroke-width="4"/>
            <rect x="420" y="145" width="110" height="22" rx="5" fill="#31435c"/>
            <rect x="420" y="181" width="110" height="22" rx="5" fill="#31435c"/>
            <rect x="420" y="217" width="110" height="22" rx="5" fill="#31435c"/>
            <rect x="275" y="290" width="255" height="28" rx="5" fill="#31435c"/>
            <rect x="275" y="338" width="190" height="24" rx="5" fill="#31435c"/>
            <circle cx="332" cy="202" r="28" fill="none" stroke="${color}" stroke-width="6"/>
        `,
        ssd: `
            <g transform="rotate(-12 400 255)">
                <rect x="160" y="190" width="480" height="125" rx="18" fill="#182337" stroke="${color}" stroke-width="8"/>
                <rect x="210" y="215" width="95" height="75" rx="8" fill="#2b3a53"/>
                <rect x="325" y="215" width="95" height="75" rx="8" fill="#2b3a53"/>
                <rect x="440" y="215" width="95" height="75" rx="8" fill="#2b3a53"/>
                <path d="M640 235h35v36h-35" fill="#f4c96b"/>
            </g>
        `,
        monitor: `
            <rect x="145" y="110" width="550" height="290" rx="25" fill="#121827" stroke="${color}" stroke-width="9"/>
            <rect x="170" y="135" width="500" height="235" rx="12" fill="#202f58"/>
            <path d="M190 332l130-135 95 91 86-101 150 148v35H170z" fill="${color}" opacity=".58"/>
            <path d="M385 402v42m-80 14h160" stroke="#bdcbe0" stroke-width="13" stroke-linecap="round"/>
        `,
    }[illustration]

    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
            <defs>
                <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#111827"/>
                    <stop offset="1" stop-color="#24334d"/>
                </linearGradient>
                <radialGradient id="glow">
                    <stop offset="0" stop-color="${color}" stop-opacity=".25"/>
                    <stop offset="1" stop-color="${color}" stop-opacity="0"/>
                </radialGradient>
            </defs>
            <rect width="800" height="600" rx="34" fill="url(#bg)"/>
            <circle cx="630" cy="120" r="230" fill="url(#glow)"/>
            <text x="44" y="58" fill="${color}" font-family="Arial,sans-serif" font-size="20" font-weight="700">SE104 TECH / ${escapeXml(type.toUpperCase())}</text>
            ${art}
            <text x="400" y="500" fill="#fff" font-family="Arial,sans-serif" font-size="25" text-anchor="middle" font-weight="700">${escapeXml(name.slice(0, 42))}</text>
            <text x="400" y="540" fill="#aab8cc" font-family="Arial,sans-serif" font-size="17" text-anchor="middle">HINH MINH HOA SAN PHAM</text>
        </svg>
    `
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

const productImage = (product) => {
    if (product.localImage) {
        const imagePath = path.join(
            repositoryRoot,
            'frontend',
            'src',
            'assets',
            'images',
            product.localImage,
        )
        const image = fs.readFileSync(imagePath)
        return `data:image/webp;base64,${image.toString('base64')}`
    }
    return productIllustration(product)
}

const seedProducts = async () => {
    await db.initDatabase()
    const now = new Date().toISOString()
    let inserted = 0
    for (const product of products) {
        const result = await db.query(`
            INSERT INTO products (
                id, name, image, type, price, "countInStock", rating, description,
                discount, "createdAt", "updatedAt"
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            ON CONFLICT (name) DO NOTHING
            RETURNING id
        `, [
            randomUUID(),
            product.name,
            productImage(product),
            product.type,
            product.price,
            product.countInStock,
            product.rating,
            product.description,
            product.discount,
            now,
            now,
        ])
        inserted += result.rowCount
    }
    console.log(`Inserted ${inserted} new products; ${products.length - inserted} already existed.`)
}

seedProducts().catch((error) => {
    console.error('Failed to seed products:', error)
    process.exitCode = 1
}).finally(async () => {
    await db.pool.end()
})
