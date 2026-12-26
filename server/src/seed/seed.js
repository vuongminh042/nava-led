import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Brand } from '../models/Brand.js';
import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { Setting } from '../models/Setting.js';
import { Wishlist } from '../models/Wishlist.js';
import { Cart } from '../models/Cart.js';

const IMG = {
  hero: '/seed-images/hero-banner.jpg',
  downlight: '/seed-images/downlight.jpg',
  tracklight: '/seed-images/tracklight.jpg',
  pendant: '/seed-images/pendant.jpg',
  panel: '/seed-images/panel.jpg',
  outdoor: '/seed-images/outdoor.jpg',
  strip: '/seed-images/strip.jpg',
};

async function seed() {
  await connectDB();
  console.log('[Seed] Clearing existing demo collections...');

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Brand.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Setting.deleteMany({}),
    Wishlist.deleteMany({}),
    Cart.deleteMany({}),
  ]);

  // Users
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('User@123', 10);

  const [admin, customer1, customer2] = await User.create([
    {
      name: 'Quản trị viên LuminaLED',
      email: 'admin@luminaled.vn',
      phone: '0901000999',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
    },
    {
      name: 'Nguyễn Minh Anh',
      email: 'khachhang@luminaled.vn',
      phone: '0912345678',
      passwordHash: userHash,
      role: 'user',
      isActive: true,
      addresses: [
        {
          fullName: 'Nguyễn Minh Anh',
          phone: '0912345678',
          province: 'TP. Hồ Chí Minh',
          district: 'Quận 3',
          ward: 'Phường Võ Thị Sáu',
          street: '215 Điện Biên Phủ',
          isDefault: true,
        },
      ],
    },
    {
      name: 'Trần Đức Huy',
      email: 'huy.tran@example.com',
      phone: '0987654321',
      passwordHash: userHash,
      role: 'user',
      isActive: true,
      addresses: [
        {
          fullName: 'Trần Đức Huy',
          phone: '0987654321',
          province: 'Hà Nội',
          district: 'Cầu Giấy',
          ward: 'Dịch Vọng Hậu',
          street: '45 Xuân Thủy',
          isDefault: true,
        },
      ],
    },
  ]);

  // Categories
  const categories = await Category.create([
    {
      name: 'Đèn âm trần',
      slug: 'den-am-tran',
      description: 'Đèn LED Downlight âm trần gọn gàng cho phòng khách, phòng ngủ và văn phòng.',
      image: { url: IMG.downlight, publicId: '' },
      sortOrder: 1,
    },
    {
      name: 'Đèn rọi ray',
      slug: 'den-roi-ray',
      description: 'Tạo điểm nhấn chiếu sáng sang trọng cho showroom, cửa hàng và tranh treo tường.',
      image: { url: IMG.tracklight, publicId: '' },
      sortOrder: 2,
    },
    {
      name: 'Đèn thả trang trí',
      slug: 'den-tha-trang-tri',
      description: 'Thiết kế tinh tế cho bàn ăn, quầy bar và phòng khách hiện đại.',
      image: { url: IMG.pendant, publicId: '' },
      sortOrder: 3,
    },
    {
      name: 'Đèn Panel & Tuýp LED',
      slug: 'den-panel-tuyp',
      description: 'Ánh sáng đều, không chói mắt, phù hợp không gian làm việc và gia đình.',
      image: { url: IMG.panel, publicId: '' },
      sortOrder: 4,
    },
    {
      name: 'Đèn ngoài trời',
      slug: 'den-ngoai-troi',
      description: 'Đèn pha, đèn hắt tường bền bỉ cho sân vườn, ban công và mặt tiền.',
      image: { url: IMG.outdoor, publicId: '' },
      sortOrder: 5,
    },
    {
      name: 'Đèn LED dây',
      slug: 'den-led-day',
      description: 'Hắt trần thạch cao, tủ bếp, kệ trang trí linh hoạt dễ lắp đặt.',
      image: { url: IMG.strip, publicId: '' },
      sortOrder: 6,
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  // Brands
  const brands = await Brand.create([
    { name: 'Rạng Đông', slug: 'rang-dong', origin: 'Việt Nam', description: 'Thương hiệu chiếu sáng hàng đầu Việt Nam.' },
    { name: 'Philips', slug: 'philips', origin: 'Hà Lan', description: 'Công nghệ ánh sáng bền bỉ, tiết kiệm điện.' },
    { name: 'Panasonic', slug: 'panasonic', origin: 'Nhật Bản', description: 'Thiết kế tinh giản, chất lượng ổn định.' },
    { name: 'Paragon', slug: 'paragon', origin: 'Việt Nam', description: 'Chuyên dụng cho nhà ở và công trình thương mại.' },
  ]);

  const brandMap = Object.fromEntries(brands.map((b) => [b.slug, b._id]));

  // Products with LED-specific specs: dimensions, light color, and wattage
  const productSeeds = [
    {
      name: 'Đèn LED Âm Trần Aura Viền Trắng',
      slug: 'den-led-am-tran-aura-vien-trang',
      shortDescription: 'Thiết kế viền mỏng tinh tế, ánh sáng dịu mắt, phù hợp phòng khách và phòng ngủ.',
      description:
        'Dòng đèn âm trần Aura mang lại vẻ đẹp tối giản cho trần thạch cao hiện đại. Dễ dàng lựa chọn màu ánh sáng vàng ấm, trung tính hoặc trắng sáng cùng nhiều kích cỡ và công suất phù hợp từng diện tích phòng.',
      category: catMap['den-am-tran'],
      brand: brandMap['philips'],
      images: [
        { url: IMG.downlight, publicId: '', alt: 'Đèn LED âm trần Aura viền trắng' },
        { url: IMG.panel, publicId: '', alt: 'Ánh sáng tán quang dịu nhẹ' },
      ],
      isFeatured: true,
      soldCount: 184,
      variants: [
        { sku: 'AURA-D90-7W-V', lightColor: 'Vàng 3000K', wattage: '7W', dimensions: 'Ø110 × 35 mm', price: 145000, salePrice: 119000, stock: 60 },
        { sku: 'AURA-D90-7W-T', lightColor: 'Trắng 6500K', wattage: '7W', dimensions: 'Ø110 × 35 mm', price: 145000, salePrice: 119000, stock: 45 },
        { sku: 'AURA-D110-9W-TT', lightColor: 'Trung tính 4000K', wattage: '9W', dimensions: 'Ø135 × 38 mm', price: 185000, salePrice: 155000, stock: 50 },
        { sku: 'AURA-D110-12W-3M', lightColor: 'Đổi 3 màu', wattage: '12W', dimensions: 'Ø145 × 40 mm', price: 229000, salePrice: 189000, stock: 38 },
      ],
    },
    {
      name: 'Đèn LED Âm Trần Rạng Đông UltraSlim',
      slug: 'den-led-am-tran-rang-dong-ultraslim',
      shortDescription: 'Thân đèn siêu mỏng dễ lắp cho trần thấp, tuổi thọ cao và tiết kiệm điện năng.',
      description:
        'Rạng Đông UltraSlim phù hợp căn hộ chung cư, hành lang và phòng ngủ có khoảng trần hẹp. Đa dạng mức công suất từ 7W đến 18W đáp ứng nhu cầu chiếu sáng linh hoạt.',
      category: catMap['den-am-tran'],
      brand: brandMap['rang-dong'],
      images: [{ url: IMG.downlight, publicId: '', alt: 'Đèn âm trần Rạng Đông UltraSlim' }],
      isFeatured: true,
      soldCount: 242,
      variants: [
        { sku: 'RD-US-7W-V', lightColor: 'Vàng 3000K', wattage: '7W', dimensions: 'Ø110 × 25 mm', price: 115000, salePrice: 95000, stock: 80 },
        { sku: 'RD-US-9W-T', lightColor: 'Trắng 6500K', wattage: '9W', dimensions: 'Ø125 × 25 mm', price: 135000, salePrice: 112000, stock: 65 },
        { sku: 'RD-US-12W-3M', lightColor: 'Đổi 3 màu', wattage: '12W', dimensions: 'Ø145 × 28 mm', price: 168000, salePrice: 139000, stock: 42 },
      ],
    },
    {
      name: 'Đèn Rọi Ray Nam Châm Spotlight Pro',
      slug: 'den-roi-ray-spotlight-pro',
      shortDescription: 'Vỏ nhôm đen nhám sang trọng, xoay góc linh hoạt tạo điểm nhấn cho không gian.',
      description:
        'Spotlight Pro là lựa chọn hoàn hảo cho showroom thời trang, quán café, phòng tranh và phòng khách phong cách hiện đại. Thiết kế tối giản tôn lên vẻ đẹp nội thất.',
      category: catMap['den-roi-ray'],
      brand: brandMap['paragon'],
      images: [{ url: IMG.tracklight, publicId: '', alt: 'Đèn rọi ray Spotlight Pro' }],
      isFeatured: true,
      soldCount: 129,
      variants: [
        { sku: 'SP-12W-V', lightColor: 'Vàng 3000K', wattage: '12W', dimensions: 'Ø55 × 110 mm', price: 290000, salePrice: 245000, stock: 34 },
        { sku: 'SP-18W-TT', lightColor: 'Trung tính 4000K', wattage: '18W', dimensions: 'Ø68 × 130 mm', price: 360000, salePrice: 310000, stock: 28 },
        { sku: 'SP-24W-T', lightColor: 'Trắng 6500K', wattage: '24W', dimensions: 'Ø80 × 150 mm', price: 420000, salePrice: null, stock: 8 },
      ],
    },
    {
      name: 'Đèn Rọi Ray Panasonic Focus Mini',
      slug: 'den-roi-ray-panasonic-focus-mini',
      shortDescription: 'Kiểu dáng gọn nhẹ hiện đại, ánh sáng tập trung làm nổi bật vật thể trang trí.',
      description:
        'Sản phẩm từ Panasonic với lớp sơn tĩnh điện bền đẹp, dễ lắp đặt trên thanh ray tiêu chuẩn. Có đủ 3 tông màu ánh sáng thông dụng.',
      category: catMap['den-roi-ray'],
      brand: brandMap['panasonic'],
      images: [{ url: IMG.tracklight, publicId: '', alt: 'Đèn rọi ray Panasonic Focus Mini' }],
      isFeatured: false,
      soldCount: 74,
      variants: [
        { sku: 'PN-FM-9W-V', lightColor: 'Vàng 3000K', wattage: '9W', dimensions: 'Ø50 × 100 mm', price: 320000, salePrice: 279000, stock: 22 },
        { sku: 'PN-FM-15W-TT', lightColor: 'Trung tính 4000K', wattage: '15W', dimensions: 'Ø62 × 125 mm', price: 390000, salePrice: 349000, stock: 16 },
      ],
    },
    {
      name: 'Đèn Thả Vòng LED Halo Gold',
      slug: 'den-tha-vong-led-halo-gold',
      shortDescription: 'Điểm nhấn nghệ thuật xa hoa với khung hợp kim mạ vàng và ánh sáng êm dịu.',
      description:
        'Đèn thả vòng Halo Gold biến phòng khách hay bàn ăn trở thành không gian chuẩn khách sạn 5 sao. Dây treo dễ dàng tùy chỉnh độ cao theo trần nhà.',
      category: catMap['den-tha-trang-tri'],
      brand: brandMap['philips'],
      images: [{ url: IMG.pendant, publicId: '', alt: 'Đèn thả vòng LED Halo Gold' }],
      isFeatured: true,
      soldCount: 68,
      variants: [
        { sku: 'HALO-M-36W-V', lightColor: 'Vàng 3000K', wattage: '36W', dimensions: 'Ø600 × 25 mm', price: 1850000, salePrice: 1590000, stock: 12 },
        { sku: 'HALO-L-48W-3M', lightColor: 'Đổi 3 màu', wattage: '48W', dimensions: 'Ø800 × 25 mm', price: 2490000, salePrice: 2190000, stock: 9 },
        { sku: 'HALO-XL-60W-3M', lightColor: 'Đổi 3 màu', wattage: '60W', dimensions: 'Ø1000 × 28 mm', price: 3290000, salePrice: null, stock: 5 },
      ],
    },
    {
      name: 'Đèn Thả Bàn Ăn Linear Aura',
      slug: 'den-tha-ban-an-linear-aura',
      shortDescription: 'Ánh sáng ấm áp lan tỏa đều trên bàn ăn hoặc đảo bếp hiện đại.',
      description:
        'Thiết kế thanh mảnh kết hợp viền kim loại sang trọng, tôn lên không gian bếp và phòng ăn gia đình Việt.',
      category: catMap['den-tha-trang-tri'],
      brand: brandMap['panasonic'],
      images: [{ url: IMG.pendant, publicId: '', alt: 'Đèn thả bàn ăn Linear Aura' }],
      isFeatured: false,
      soldCount: 41,
      variants: [
        { sku: 'LIN-M-24W-V', lightColor: 'Vàng 3000K', wattage: '24W', dimensions: '900 × 60 × 45 mm', price: 1250000, salePrice: 1090000, stock: 18 },
        { sku: 'LIN-L-36W-TT', lightColor: 'Trung tính 4000K', wattage: '36W', dimensions: '1200 × 60 × 45 mm', price: 1590000, salePrice: 1390000, stock: 14 },
      ],
    },
    {
      name: 'Đèn LED Panel Vuông Siêu Mỏng',
      slug: 'den-led-panel-vuong-sieu-mong',
      shortDescription: 'Phân bổ ánh sáng rộng đều, lựa chọn hàng đầu cho văn phòng, cửa hàng và bếp.',
      description:
        'Đèn LED Panel vuông thiết kế phẳng sát trần, chống lóa nhẹ nhàng giúp làm việc thoải mái suốt cả ngày.',
      category: catMap['den-panel-tuyp'],
      brand: brandMap['rang-dong'],
      images: [{ url: IMG.panel, publicId: '', alt: 'Đèn LED Panel vuông siêu mỏng' }],
      isFeatured: true,
      soldCount: 156,
      variants: [
        { sku: 'PNL-300-18W-T', lightColor: 'Trắng 6500K', wattage: '18W', dimensions: '300 × 300 × 12 mm', price: 245000, salePrice: 215000, stock: 50 },
        { sku: 'PNL-600-40W-T', lightColor: 'Trắng 6500K', wattage: '40W', dimensions: '600 × 600 × 12 mm', price: 495000, salePrice: 439000, stock: 40 },
        { sku: 'PNL-600-48W-TT', lightColor: 'Trung tính 4000K', wattage: '48W', dimensions: '600 × 600 × 12 mm', price: 545000, salePrice: null, stock: 32 },
      ],
    },
    {
      name: 'Đèn LED Tuýp Bán Nguyệt Lumina',
      slug: 'den-led-tuyp-ban-nguyet-lumina',
      shortDescription: 'Kiểu dáng liền máng hiện đại, lắp nổi trực tiếp tiện lợi và sáng rộng.',
      description:
        'Phù hợp chiếu sáng phòng học, nhà bếp, cửa hàng và kho nhỏ với khả năng chiếu sáng mạnh mẽ và tuổi thọ bền lâu.',
      category: catMap['den-panel-tuyp'],
      brand: brandMap['paragon'],
      images: [{ url: IMG.panel, publicId: '', alt: 'Đèn LED tuýp bán nguyệt Lumina' }],
      isFeatured: false,
      soldCount: 98,
      variants: [
        { sku: 'TBN-06M-18W-T', lightColor: 'Trắng 6500K', wattage: '18W', dimensions: '600 × 75 × 26 mm', price: 129000, salePrice: 109000, stock: 70 },
        { sku: 'TBN-12M-36W-T', lightColor: 'Trắng 6500K', wattage: '36W', dimensions: '1200 × 75 × 26 mm', price: 199000, salePrice: 169000, stock: 55 },
        { sku: 'TBN-12M-40W-TT', lightColor: 'Trung tính 4000K', wattage: '40W', dimensions: '1200 × 75 × 26 mm', price: 219000, salePrice: null, stock: 25 },
      ],
    },
    {
      name: 'Đèn Hắt Tường Ngoài Trời Urban',
      slug: 'den-hat-tuong-ngoai-troi-urban',
      shortDescription: 'Hợp kim nhôm đúc sơn xám đậm sang trọng cho ban công, cột nhà và sân vườn.',
      description:
        'Tạo hiệu ứng ánh sáng 2 đầu độc đáo trên mảng tường ngoại thất hoặc hành lang. Kiểu dáng vuông vắn mạnh mẽ.',
      category: catMap['den-ngoai-troi'],
      brand: brandMap['panasonic'],
      images: [{ url: IMG.outdoor, publicId: '', alt: 'Đèn hắt tường ngoài trời Urban' }],
      isFeatured: true,
      soldCount: 83,
      variants: [
        { sku: 'URB-10W-V', lightColor: 'Vàng 3000K', wattage: '10W', dimensions: '100 × 100 × 100 mm', price: 320000, salePrice: 269000, stock: 30 },
        { sku: 'URB-18W-V', lightColor: 'Vàng 3000K', wattage: '18W', dimensions: '150 × 110 × 110 mm', price: 450000, salePrice: 389000, stock: 20 },
      ],
    },
    {
      name: 'Đèn Pha LED Sân Vườn Nova',
      slug: 'den-pha-led-san-vuon-nova',
      shortDescription: 'Ánh sáng mạnh mẽ góc chiếu rộng, thích hợp sân vườn, bảng hiệu và mặt tiền.',
      description:
        'Thiết kế khung nhôm chắc chắn, tản nhiệt nhanh, dễ dàng lắp đặt trên tường hoặc chân đế ngoài trời.',
      category: catMap['den-ngoai-troi'],
      brand: brandMap['rang-dong'],
      images: [{ url: IMG.outdoor, publicId: '', alt: 'Đèn pha LED sân vườn Nova' }],
      isFeatured: false,
      soldCount: 64,
      variants: [
        { sku: 'NOVA-30W-T', lightColor: 'Trắng 6500K', wattage: '30W', dimensions: '180 × 140 × 35 mm', price: 365000, salePrice: 315000, stock: 24 },
        { sku: 'NOVA-50W-V', lightColor: 'Vàng 3000K', wattage: '50W', dimensions: '220 × 175 × 40 mm', price: 520000, salePrice: 449000, stock: 7 },
      ],
    },
    {
      name: 'Đèn LED Dây Cuộn Neon Flex',
      slug: 'den-led-day-cuon-neon-flex',
      shortDescription: 'Dẻo dai dễ uốn cong, lý tưởng hắt trần giật cấp, tủ bếp và kệ trưng bày.',
      description:
        'Ánh sáng liền mạch không lộ hạt LED, tạo đường sáng hiện đại và ấm cúng cho mọi góc nhà.',
      category: catMap['den-led-day'],
      brand: brandMap['philips'],
      images: [{ url: IMG.strip, publicId: '', alt: 'Đèn LED dây cuộn Neon Flex' }],
      isFeatured: true,
      soldCount: 192,
      variants: [
        { sku: 'NF-5M-12W-V', lightColor: 'Vàng 3000K', wattage: '12W', dimensions: '5000 × 8 × 16 mm', price: 295000, salePrice: 249000, stock: 48 },
        { sku: 'NF-5M-12W-TT', lightColor: 'Trung tính 4000K', wattage: '12W', dimensions: '5000 × 8 × 16 mm', price: 295000, salePrice: 249000, stock: 40 },
        { sku: 'NF-10M-24W-T', lightColor: 'Trắng 6500K', wattage: '24W', dimensions: '10000 × 8 × 16 mm', price: 540000, salePrice: 469000, stock: 26 },
      ],
    },
    {
      name: 'Đèn LED Dây Hắt Trần Basic',
      slug: 'den-led-day-hat-tran-basic',
      shortDescription: 'Chi phí tiết kiệm, dễ cắt nối phù hợp hắt khe trần phòng khách và phòng ngủ.',
      description:
        'Dòng đèn LED dây phổ thông bán chạy nhất cho công trình dân dụng và căn hộ mới bàn giao.',
      category: catMap['den-led-day'],
      brand: brandMap['rang-dong'],
      images: [{ url: IMG.strip, publicId: '', alt: 'Đèn LED dây hắt trần Basic' }],
      isFeatured: false,
      soldCount: 147,
      variants: [
        { sku: 'HT-5M-9W-V', lightColor: 'Vàng 3000K', wattage: '9W', dimensions: '5000 × 10 × 4 mm', price: 155000, salePrice: 129000, stock: 90 },
        { sku: 'HT-10M-18W-3M', lightColor: 'Đổi 3 màu', wattage: '18W', dimensions: '10000 × 10 × 4 mm', price: 285000, salePrice: 239000, stock: 44 },
      ],
    },
  ];

  const createdProducts = [];
  for (const p of productSeeds) {
    const doc = new Product(p);
    await doc.save();
    createdProducts.push(doc);
  }

  // Coupons
  await Coupon.create([
    {
      code: 'WELCOME10',
      description: 'Giảm 10% cho đơn hàng đầu tiên (tối đa 200.000₫)',
      discountType: 'percent',
      discountValue: 10,
      maxDiscount: 200000,
      minOrderValue: 300000,
      usageLimit: 100,
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'GIAM50K',
      description: 'Giảm trực tiếp 50.000₫ cho đơn từ 500.000₫',
      discountType: 'fixed',
      discountValue: 50000,
      minOrderValue: 500000,
      usageLimit: 50,
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'LUXURY15',
      description: 'Ưu đãi đèn thả trang trí giảm 15% (tối đa 500.000₫)',
      discountType: 'percent',
      discountValue: 15,
      maxDiscount: 500000,
      minOrderValue: 1500000,
      usageLimit: 30,
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  ]);

  // Sample Orders across recent days for Dashboard charts
  const makeItem = (product, vIdx, qty) => {
    const v = product.variants[vIdx] || product.variants[0];
    const unitPrice = v.salePrice && v.salePrice < v.price ? v.salePrice : v.price;
    return {
      product: product._id,
      variantId: v._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0]?.url || '',
      sku: v.sku,
      lightColor: v.lightColor,
      wattage: v.wattage,
      dimensions: v.dimensions,
      unitPrice,
      originalPrice: v.price,
      quantity: qty,
      subtotal: unitPrice * qty,
    };
  };

  const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

  const sampleOrders = [
    {
      orderCode: 'LED-20261210-A1B2',
      user: customer1._id,
      items: [makeItem(createdProducts[0], 0, 10), makeItem(createdProducts[4], 0, 1)],
      shippingAddress: {
        fullName: customer1.name,
        phone: customer1.phone,
        email: customer1.email,
        province: 'TP. Hồ Chí Minh',
        district: 'Quận 3',
        ward: 'Phường Võ Thị Sáu',
        street: '215 Điện Biên Phủ',
      },
      paymentMethod: 'VIETQR',
      paymentStatus: 'paid',
      status: 'completed',
      subtotal: 2780000,
      discount: 200000,
      shippingFee: 0,
      total: 2580000,
      couponCode: 'WELCOME10',
      statusHistory: [
        { status: 'pending', note: 'Đặt hàng thành công', at: daysAgo(10) },
        { status: 'confirmed', note: 'Đã xác nhận thanh toán VietQR', at: daysAgo(9) },
        { status: 'transit', note: 'Đơn hàng đang vận chuyển', at: daysAgo(8) },
        { status: 'shipping', note: 'Đang giao hàng', at: daysAgo(7) },
        { status: 'completed', note: 'Giao hàng thành công', at: daysAgo(6) },
      ],
      createdAt: daysAgo(10),
    },
    {
      orderCode: 'LED-20261214-C3D4',
      user: customer2._id,
      items: [makeItem(createdProducts[2], 1, 4)],
      shippingAddress: {
        fullName: customer2.name,
        phone: customer2.phone,
        email: customer2.email,
        province: 'Hà Nội',
        district: 'Cầu Giấy',
        ward: 'Dịch Vọng Hậu',
        street: '45 Xuân Thủy',
      },
      paymentMethod: 'COD',
      paymentStatus: 'paid',
      status: 'completed',
      subtotal: 1240000,
      discount: 0,
      shippingFee: 0,
      total: 1240000,
      statusHistory: [
        { status: 'pending', note: 'Đặt hàng thành công', at: daysAgo(6) },
        { status: 'completed', note: 'Giao thành công & thu COD', at: daysAgo(3) },
      ],
      createdAt: daysAgo(6),
    },
    {
      orderCode: 'LED-20261217-E5F6',
      user: customer1._id,
      items: [makeItem(createdProducts[6], 1, 3)],
      shippingAddress: {
        fullName: customer1.name,
        phone: customer1.phone,
        email: customer1.email,
        province: 'TP. Hồ Chí Minh',
        district: 'Quận 3',
        ward: 'Phường Võ Thị Sáu',
        street: '215 Điện Biên Phủ',
      },
      paymentMethod: 'VIETQR',
      paymentStatus: 'paid',
      status: 'shipping',
      subtotal: 1317000,
      discount: 50000,
      shippingFee: 0,
      total: 1267000,
      couponCode: 'GIAM50K',
      statusHistory: [
        { status: 'pending', note: 'Đặt hàng thành công', at: daysAgo(3) },
        { status: 'confirmed', note: 'Đã đóng gói tại kho', at: daysAgo(2) },
        { status: 'transit', note: 'Đang vận chuyển đến kho giao hàng', at: daysAgo(2) },
        { status: 'shipping', note: 'Đơn vị vận chuyển đang giao', at: daysAgo(1) },
      ],
      createdAt: daysAgo(3),
    },
    {
      orderCode: 'LED-20261219-G7H8',
      user: customer2._id,
      items: [makeItem(createdProducts[10], 0, 2)],
      shippingAddress: {
        fullName: customer2.name,
        phone: customer2.phone,
        email: customer2.email,
        province: 'Hà Nội',
        district: 'Cầu Giấy',
        ward: 'Dịch Vọng Hậu',
        street: '45 Xuân Thủy',
      },
      paymentMethod: 'COD',
      paymentStatus: 'pending',
      status: 'pending',
      subtotal: 498000,
      discount: 0,
      shippingFee: 30000,
      total: 528000,
      statusHistory: [{ status: 'pending', note: 'Khách hàng đặt đơn thành công', at: daysAgo(1) }],
      createdAt: daysAgo(1),
    },
  ];

  const orders = await Order.insertMany(sampleOrders);

  // Sample Reviews (verified purchases)
  await Review.create([
    {
      product: createdProducts[0]._id,
      user: customer1._id,
      order: orders[0]._id,
      rating: 5,
      comment: 'Đèn sáng dịu mắt, viền trắng mỏng lắp lên trần rất sang. Giao hàng nhanh, đóng gói kỹ!',
      adminReply: 'Cảm ơn Minh Anh đã tin dùng LuminaLED ạ!',
      isApproved: true,
    },
    {
      product: createdProducts[4]._id,
      user: customer1._id,
      order: orders[0]._id,
      rating: 5,
      comment: 'Đèn thả vòng vàng cực đẹp, phòng ăn ấm cúng hơn hẳn. Sẽ ủng hộ shop thêm!',
      isApproved: true,
    },
    {
      product: createdProducts[2]._id,
      user: customer2._id,
      order: orders[1]._id,
      rating: 4,
      comment: 'Đèn rọi chắc chắn, ánh sáng trung tính lên màu tranh rất chuẩn.',
      isApproved: true,
    },
  ]);

  // Update rating averages for reviewed products
  await Product.findByIdAndUpdate(createdProducts[0]._id, { ratingAvg: 5, ratingCount: 1 });
  await Product.findByIdAndUpdate(createdProducts[4]._id, { ratingAvg: 5, ratingCount: 1 });
  await Product.findByIdAndUpdate(createdProducts[2]._id, { ratingAvg: 4, ratingCount: 1 });

  // Settings & Banners
  await Setting.create({
    key: 'global',
    storeName: 'LuminaLED',
    tagline: 'Giải pháp chiếu sáng LED hiện đại cho mọi không gian',
    hotline: '0373256336',
    email: 'lienhe@luminaled.vn',
    address: '246 Ỷ La - Dương Nội - Hà Đông - Hà Nội',
    openingHours: '08:00 - 17:00 (Thứ 2 - Thứ 7)',
    shippingFee: 30000,
    freeShippingThreshold: 1000000,
    bankInfo: {
      bankId: 'VCB',
      bankName: 'Vietcombank',
      accountNo: '0123456789',
      accountName: 'CONG TY TNHH NAVA LED',
    },
    banners: [
      {
        title: 'Thắp sáng không gian sống với ánh sáng LED tinh tế',
        subtitle: 'Đa dạng kích thước, màu ánh sáng và công suất — dễ dàng chọn đúng mẫu đèn phù hợp cho ngôi nhà của bạn.',
        badge: 'Bộ sưu tập 2026',
        ctaText: 'Khám phá sản phẩm',
        ctaLink: '/products',
        image: { url: IMG.hero, publicId: '' },
        isActive: true,
        sortOrder: 1,
      },
      {
        title: 'Đèn thả trang trí Halo Gold — Giảm đến 15%',
        subtitle: 'Tạo điểm nhấn đẳng cấp cho phòng khách và bàn ăn với ánh sáng vàng ấm 3000K và chế độ đổi 3 màu linh hoạt.',
        badge: 'Ưu đãi đặc biệt',
        ctaText: 'Xem đèn thả',
        ctaLink: '/products?category=den-tha-trang-tri',
        image: { url: IMG.pendant, publicId: '' },
        isActive: true,
        sortOrder: 2,
      },
    ],
  });

  console.log('[Seed] Done! Demo accounts:');
  console.log('  Admin:    admin@luminaled.vn / Admin@123');
  console.log('  Customer: khachhang@luminaled.vn / User@123');
  console.log('  Products:', createdProducts.length, '| Categories:', categories.length, '| Brands:', brands.length);
  process.exit(0);
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
