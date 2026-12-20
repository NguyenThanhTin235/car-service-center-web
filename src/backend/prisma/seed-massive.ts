import {
  PrismaClient, Prisma,
  EmployeePosition, VehicleSize, VehicleStatus, PricingType,
  AppointmentStatus, IntakeType, IntakeStatus,
  WorkOrderSourceType, WorkOrderStatus, FuelLevel, CheckInStatus,
  ServiceStatus, InspectionStatus, InspectionResultValue,
  Severity, FindingStatus, MarkerType, JobStatus, PartAllocationStatus,
  QuotationType, QuotationStatus, LineType, QcResult,
  ItemType, ReceiptType, GoodsReceiptStatus, MovementType, ReferenceType, AdjustmentStatus,
  InvoiceStatus, PaymentMethod, PaymentStatus,
  CatalogType, InspectionTemplateType,
  NotificationType, AuditAction,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const DEFAULT_IMAGE = "https://res.cloudinary.com/dmxxo6wgl/image/upload/v1788942602/image_dn3hj9.jpg";
const DEFAULT_PASSWORD = 'password123';

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(startDaysAgo: number, endDaysAgo: number): Date {
  const now = new Date();
  const start = new Date(now.getTime() - startDaysAgo * 86400000);
  const end = new Date(now.getTime() - endDaysAgo * 86400000);
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function futureDate(daysAhead: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d;
}

function generateVietnamesePhone(): string {
  const prefixes = ['090', '091', '092', '093', '094', '070', '076', '077', '078', '079', '081', '082', '083', '084', '085', '088', '056', '058'];
  return `${randomFrom(prefixes)}${randomBetween(1000000, 9999999)}`;
}

function generateLicensePlate(): string {
  const cities = ['51G', '51H', '51K', '30A', '30H', '29A', '43A', '92C', '36A', '60A', '61A', '72A', '37A', '34A', '15A'];
  return `${randomFrom(cities)}-${randomBetween(100, 999)}.${randomBetween(10, 99)}`;
}

const licensePlatesUsed = new Set<string>();
function uniqueLicensePlate(): string {
  let plate: string;
  do { plate = generateLicensePlate(); } while (licensePlatesUsed.has(plate));
  licensePlatesUsed.add(plate);
  return plate;
}

const phonesUsed = new Set<string>();
function uniquePhone(): string {
  let phone: string;
  do { phone = generateVietnamesePhone(); } while (phonesUsed.has(phone));
  phonesUsed.add(phone);
  return phone;
}

// ==========================================
// DATA POOLS (Vietnamese, referenced from CSV)
// ==========================================

// Tên khách hàng Việt Nam
const CUSTOMER_NAMES = [
  'Nguyễn Văn An', 'Trần Thị Bích', 'Lê Hoàng Dũng', 'Phạm Minh Châu',
  'Võ Thanh Tùng', 'Đặng Thu Hà', 'Bùi Quốc Huy', 'Hoàng Thị Lan',
  'Huỳnh Anh Khoa', 'Ngô Phương Linh', 'Đỗ Minh Trí', 'Vũ Thị Mai',
  'Trương Quốc Bảo', 'Lý Thị Ngọc', 'Phan Văn Đức', 'Hồ Thị Thanh',
  'Dương Minh Tuấn', 'Mai Thị Hương', 'Tô Quốc Khánh', 'Lưu Thị Yến',
  'Nguyễn Thành Long', 'Trần Văn Phú', 'Lê Thị Kim', 'Phạm Hoàng Nam',
  'Võ Thị Hồng', 'Đặng Văn Sơn', 'Bùi Thị Trang', 'Hoàng Minh Quân',
  'Huỳnh Thị Diệu', 'Ngô Văn Thắng'
];

// Tên nhân viên
const STAFF_NAMES = [
  'Trần Quốc Việt', 'Nguyễn Thị Hạnh', 'Lê Văn Mạnh', 'Phạm Thị Ngân',
  'Võ Minh Đạt', 'Đặng Văn Hải', 'Bùi Thị Oanh', 'Hoàng Văn Kiên',
  'Huỳnh Minh Phong', 'Ngô Văn Tài', 'Đỗ Quốc Trung', 'Vũ Văn Hưng',
  'Trương Minh Hoàng', 'Lý Văn Bình', 'Phan Thị Ngọc Anh', 'Hồ Văn Lâm',
  'Dương Văn Thành', 'Mai Văn Khải', 'Tô Văn Đông', 'Lưu Minh Hiếu'
];

// Xe & hãng (từ Vehicle.csv + ML_Car_Diagnostic.csv)
const VEHICLE_DATA: { make: string; models: { name: string; years: number[] }[] }[] = [
  {
    make: 'Toyota', models: [
      { name: 'Vios', years: [2019, 2020, 2021, 2022, 2023] },
      { name: 'Camry', years: [2018, 2019, 2020, 2021, 2022] },
      { name: 'Corolla Cross', years: [2020, 2021, 2022, 2023] },
      { name: 'Fortuner', years: [2019, 2020, 2021, 2022] },
      { name: 'Innova', years: [2018, 2019, 2020, 2021] },
      { name: 'Land Cruiser', years: [2020, 2021, 2022] },
    ]
  },
  {
    make: 'Honda', models: [
      { name: 'City', years: [2019, 2020, 2021, 2022, 2023] },
      { name: 'Civic', years: [2019, 2020, 2021, 2022] },
      { name: 'CR-V', years: [2018, 2019, 2020, 2021, 2022] },
      { name: 'Accord', years: [2019, 2020, 2021] },
      { name: 'HR-V', years: [2022, 2023] },
    ]
  },
  {
    make: 'Hyundai', models: [
      { name: 'Accent', years: [2018, 2019, 2020, 2021, 2022] },
      { name: 'Tucson', years: [2019, 2020, 2021, 2022] },
      { name: 'Santa Fe', years: [2019, 2020, 2021, 2022] },
      { name: 'Creta', years: [2022, 2023] },
    ]
  },
  {
    make: 'Kia', models: [
      { name: 'Seltos', years: [2020, 2021, 2022, 2023] },
      { name: 'Sportage', years: [2018, 2019, 2020, 2021] },
      { name: 'Carnival', years: [2021, 2022, 2023] },
      { name: 'Sorento', years: [2020, 2021, 2022] },
    ]
  },
  {
    make: 'Ford', models: [
      { name: 'Ranger', years: [2018, 2019, 2020, 2021, 2022] },
      { name: 'Everest', years: [2019, 2020, 2021, 2022, 2023] },
      { name: 'Territory', years: [2022, 2023] },
    ]
  },
  {
    make: 'Mercedes-Benz', models: [
      { name: 'C200', years: [2019, 2020, 2021, 2022] },
      { name: 'E300', years: [2020, 2021, 2022] },
      { name: 'GLC 200', years: [2020, 2021, 2022] },
      { name: 'S-Class', years: [2020, 2021] },
    ]
  },
  {
    make: 'BMW', models: [
      { name: '3 Series', years: [2019, 2020, 2021, 2022] },
      { name: '5 Series', years: [2020, 2021, 2022, 2023] },
      { name: 'X3', years: [2020, 2021, 2022] },
      { name: 'X5', years: [2021, 2022] },
    ]
  },
  {
    make: 'Nissan', models: [
      { name: 'Navara', years: [2018, 2019, 2020, 2021] },
      { name: 'X-Trail', years: [2019, 2020, 2021] },
      { name: 'Almera', years: [2021, 2022, 2023] },
    ]
  },
];

const COLORS = ['Trắng', 'Đen', 'Bạc', 'Xám', 'Đỏ', 'Xanh dương', 'Xanh lá', 'Nâu', 'Vàng cát'];

// Mô tả lỗi & chẩn đoán (từ ML_Car_Diagnostic.csv)
const COMPLAINTS = [
  'Đèn pha nhấp nháy', 'Lỗi cửa sổ điện', 'Động cơ bỏ máy', 'Quá nhiệt hộp số',
  'Nhanh hết bình ắc quy', 'Trượt số', 'Xe không khởi động được', 'Quá nhiệt động cơ',
  'Bàn đạp phanh nhẹ hẫng', 'Phanh kêu', 'Sáng đèn báo lỗi động cơ',
  'Kêu rột rột khi sang số', 'Khói từ ống xả', 'Phanh kêu rít', 'Đèn cảnh báo ắc quy',
  'Xe rung khi chạy tốc độ cao', 'Lái xe bị lệch hướng', 'Tiếng kêu từ gầm xe',
  'Điều hòa không mát', 'Xe có mùi khét khi chạy',
];

const DIAGNOSES = [
  'Lỏng dây điện', 'Lỗi mô tơ nâng hạ kính', 'Đứt dây đai cam', 'Dầu hộp số bị đặc',
  'Hết bình ắc quy', 'Mòn bộ ly hợp', 'Mòn bugi', 'Thiếu dầu phanh',
  'Cong vênh đĩa phanh', 'Hỏng củ đề', 'Rò rỉ nước làm mát', 'Hỏng bơm nước',
  'Mòn má phanh', 'Hỏng phuộc giảm xóc', 'Thiếu ga điều hòa',
];

// Bộ kịch bản chẩn đoán chuyên sâu (Ground Truth cho AI Training/Context)
const CAR_SCENARIOS = [
  {
    stIdx: 0, // Thay dầu máy
    complaint: 'Đến hạn bảo dưỡng định kỳ, kiểm tra tổng thể động cơ',
    exterior: 'Tốt, không hư hại ngoại thất',
    findingDesc: 'Dầu máy xuống mức thấp dưới vạch L, chuyển màu đen sẫm',
    findingRec: 'Cần xả dầu động cơ cũ và thay thế lọc dầu mới',
    marker: MarkerType.OTHER,
    severity: Severity.LOW,
    partItemIdx: 20, // Dầu máy 5W-30
    partQty: 1,
  },
  {
    stIdx: 9, // Thay má phanh trước
    complaint: 'Phanh phát ra tiếng kêu rít chói tai khi rà phanh, bàn đạp rung',
    exterior: 'Bình thường, mâm xe bám nhiều mạt bụi phanh đen',
    findingDesc: 'Má phanh đĩa trước mòn trơ xương sắt chỉ còn dưới 1.5mm, đĩa phanh xước rãnh',
    findingRec: 'Thay gấp bộ má phanh trước và láng đĩa phanh',
    marker: MarkerType.DAMAGE,
    severity: Severity.HIGH,
    partItemIdx: 2, // Má phanh trước
    partQty: 1,
  },
  {
    stIdx: 12, // Thay bình ắc quy
    complaint: 'Xe đề khó nổ vào buổi sáng, đèn taplo chập chờn sụt áp',
    exterior: 'Bình thường',
    findingDesc: 'Cọc bình ắc quy bám muối xanh, điện áp tĩnh tụt dưới 11.2V không tích được điện',
    findingRec: 'Thay bình ắc quy mới 12V 60Ah và vệ sinh cọc bình',
    marker: MarkerType.DAMAGE,
    severity: Severity.HIGH,
    partItemIdx: 9, // Bình ắc quy
    partQty: 1,
  },
  {
    stIdx: 4, // Thay bugi & bô bin
    complaint: 'Động cơ bị rung giật mạnh khi dừng chờ đèn đỏ, tăng tốc bị hụt hơi',
    exterior: 'Tốt',
    findingDesc: 'Bugi máy số 1 mòn điện cực đánh lửa chập chờn, bô bin đánh lửa bị nứt vỏ cách điện',
    findingRec: 'Thay bộ 4 bugi Iridium và bô bin đánh lửa',
    marker: MarkerType.DAMAGE,
    severity: Severity.CRITICAL,
    partItemIdx: 5, // Bugi
    partQty: 4,
  },
  {
    stIdx: 15, // Thay phuộc giảm xóc
    complaint: 'Xe qua gờ giảm tốc bị bồng bềnh dằn xóc, có tiếng kêu lục cục ở bánh trước',
    exterior: 'Gầm trước có dấu hiệu bám dính dầu ẩm',
    findingDesc: 'Phuộc giảm xóc trước bên phụ xì dầu nặng, cao su tăm bông rách nát',
    findingRec: 'Thay cụm phuộc giảm xóc trước và cân chỉnh độ chụm bánh xe',
    marker: MarkerType.DAMAGE,
    severity: Severity.MEDIUM,
    partItemIdx: 7, // Phuộc giảm xóc trước
    partQty: 2,
  },
  {
    stIdx: 17, // Sơn lại panel
    complaint: 'Xe bị va chạm quẹt vào cột bê tông hầm xe',
    exterior: 'Trầy xước ba-đờ-xốc trước góc bên tài, móp nhẹ cánh cửa',
    findingDesc: 'Cản trước trầy xước sâu lộ lớp nhựa đen diện tích 30x15cm, mép tai vè trước biến dạng',
    findingRec: 'Gò nắn nắn chỉnh panel và sơn sấy dặm cản trước',
    marker: MarkerType.SCRATCH,
    severity: Severity.MEDIUM,
    partItemIdx: 29, // Sơn lót chống gỉ
    partQty: 1,
  },
];

// ==========================================
// MAIN SEED FUNCTION
// ==========================================

async function main() {
  console.log('🚀 ===== BẮT ĐẦU SEED DỮ LIỆU QUY MÔ LỚN =====');
  const startTime = Date.now();

  // ==========================================
  // 1. CLEAR DATABASE
  // ==========================================
  console.log('\n🧹 [1/10] Xóa toàn bộ dữ liệu cũ...');
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0;');
  const tables = await prisma.$queryRaw<Array<any>>`SELECT table_name as tableName FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name != '_prisma_migrations';`;
  for (const { tableName } of tables) {
    if (tableName !== '_prisma_migrations') {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${tableName}\`;`);
    }
  }
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1;');
  console.log('   ✅ Database đã được xóa sạch.');

  // ==========================================
  // 2. MASTER DATA
  // ==========================================
  console.log('\n📦 [2/10] Tạo Master Data...');

  // 2.1 Roles
  const rolesData = ['ADMIN', 'MANAGER', 'DESK STAFF', 'SA', 'TECHNICIAN', 'CUSTOMER'];
  const createdRoles: any[] = [];
  for (const r of rolesData) createdRoles.push(await prisma.role.create({ data: { name: r } }));
  const [roleAdmin, roleManager, roleDeskStaff, roleSA, roleTechnician, roleCustomer] = createdRoles;
  console.log('   ✅ 6 Roles');

  // 2.2 SystemCatalogs
  const catalogs: any = {};
  // UOM
  const uomNames = ['Cái', 'Bộ', 'Lít', 'Mét', 'Kg', 'Hộp', 'Chai', 'Cuộn'];
  const uomCatalogs: any[] = [];
  for (const u of uomNames) uomCatalogs.push(await prisma.systemCatalog.create({ data: { catalog_type: CatalogType.UOM, name: u } }));
  catalogs.uom = uomCatalogs;
  // CANCEL_REASON
  for (const r of ['Khách đổi ý', 'Không liên lạc được', 'Giá quá cao', 'Chuyển xưởng khác']) {
    await prisma.systemCatalog.create({ data: { catalog_type: CatalogType.CANCEL_REASON, name: r } });
  }
  // ADJUST_REASON
  for (const r of ['Hàng hỏng', 'Kiểm kê chênh lệch', 'Hết hạn sử dụng']) {
    await prisma.systemCatalog.create({ data: { catalog_type: CatalogType.ADJUST_REASON, name: r } });
  }
  // BRAND (Thương hiệu phụ tùng)
  const brandNames = ['Toyota OEM', 'Bosch', 'Denso', 'NGK', 'Castrol', 'Mobil', 'Shell', 'Brembo', 'KYB', 'GS Yuasa'];
  const brandCatalogs: any[] = [];
  for (let i = 0; i < brandNames.length; i++) {
    brandCatalogs.push(await prisma.systemCatalog.create({ data: { catalog_type: CatalogType.BRAND, name: brandNames[i], sort_order: i } }));
  }
  catalogs.brand = brandCatalogs;
  console.log('   ✅ 25 SystemCatalogs');

  // 2.3 Skills
  const skillNames = [
    'Sửa chữa động cơ xăng', 'Sửa chữa động cơ diesel', 'Hệ thống điện ô tô',
    'Hệ thống phanh', 'Hệ thống treo & gầm', 'Hộp số tự động',
    'Hộp số sàn', 'Sơn ô tô', 'Gò đồng thân vỏ',
    'Chẩn đoán OBD-II', 'Điều hòa ô tô', 'Chăm sóc nội thất'
  ];
  const skills: any[] = [];
  for (const s of skillNames) skills.push(await prisma.skill.create({ data: { name: s } }));
  console.log('   ✅ 12 Skills');

  // 2.4 ServiceCategories
  const categoryData = [
    { name: 'Bảo dưỡng định kỳ', description: 'Các dịch vụ bảo dưỡng theo định kỳ km hoặc thời gian' },
    { name: 'Sửa chữa động cơ', description: 'Sửa chữa các hư hỏng liên quan đến động cơ' },
    { name: 'Sửa chữa hộp số', description: 'Bảo dưỡng và sửa chữa hộp số' },
    { name: 'Hệ thống phanh', description: 'Kiểm tra, sửa chữa và thay thế hệ thống phanh' },
    { name: 'Hệ thống điện & Ắc quy', description: 'Sửa chữa hệ thống điện, máy phát, ắc quy' },
    { name: 'Hệ thống treo & Gầm', description: 'Sửa chữa giảm xóc, thước lái, rotuyn' },
    { name: 'Sơn & Đồng', description: 'Sơn lại, gò nắn thân vỏ xe' },
    { name: 'Chăm sóc & Vệ sinh', description: 'Vệ sinh nội thất, detailing, phủ ceramic' },
  ];
  const serviceCategories: any[] = [];
  for (let i = 0; i < categoryData.length; i++) {
    serviceCategories.push(await prisma.serviceCategory.create({
      data: { name: categoryData[i].name, description: categoryData[i].description, sort_order: i + 1 }
    }));
  }
  console.log('   ✅ 8 ServiceCategories');

  // 2.5 Services + VehicleSizePrices
  const serviceData: { catIdx: number; name: string; pricingType: PricingType; fixedPrice?: number; basePrice: number }[] = [
    // Cat 0: Bảo dưỡng định kỳ
    { catIdx: 0, name: 'Thay dầu máy', pricingType: PricingType.VEHICLE_SIZE, basePrice: 350000 },
    { catIdx: 0, name: 'Bảo dưỡng 10.000 km', pricingType: PricingType.VEHICLE_SIZE, basePrice: 800000 },
    { catIdx: 0, name: 'Bảo dưỡng 40.000 km', pricingType: PricingType.VEHICLE_SIZE, basePrice: 2500000 },
    // Cat 1: Sửa chữa động cơ
    { catIdx: 1, name: 'Sửa chữa quá nhiệt động cơ', pricingType: PricingType.LABOUR_PARTS, basePrice: 3000000 },
    { catIdx: 1, name: 'Thay bugi & bô bin', pricingType: PricingType.FIXED, fixedPrice: 1200000, basePrice: 1200000 },
    { catIdx: 1, name: 'Sửa chữa động cơ bỏ máy', pricingType: PricingType.LABOUR_PARTS, basePrice: 4500000 },
    // Cat 2: Sửa chữa hộp số
    { catIdx: 2, name: 'Thay dầu hộp số', pricingType: PricingType.VEHICLE_SIZE, basePrice: 600000 },
    { catIdx: 2, name: 'Đại tu hộp số', pricingType: PricingType.LABOUR_PARTS, basePrice: 8000000 },
    { catIdx: 2, name: 'Sửa trượt số', pricingType: PricingType.LABOUR_PARTS, basePrice: 5000000 },
    // Cat 3: Hệ thống phanh
    { catIdx: 3, name: 'Thay má phanh trước', pricingType: PricingType.VEHICLE_SIZE, basePrice: 500000 },
    { catIdx: 3, name: 'Thay đĩa phanh', pricingType: PricingType.VEHICLE_SIZE, basePrice: 1500000 },
    { catIdx: 3, name: 'Bảo dưỡng phanh tổng quát', pricingType: PricingType.VEHICLE_SIZE, basePrice: 900000 },
    // Cat 4: Hệ thống điện & Ắc quy
    { catIdx: 4, name: 'Thay bình ắc quy', pricingType: PricingType.FIXED, fixedPrice: 2000000, basePrice: 2000000 },
    { catIdx: 4, name: 'Sửa chữa hệ thống điện', pricingType: PricingType.LABOUR_PARTS, basePrice: 1500000 },
    { catIdx: 4, name: 'Thay máy phát điện', pricingType: PricingType.LABOUR_PARTS, basePrice: 5000000 },
    // Cat 5: Hệ thống treo & Gầm
    { catIdx: 5, name: 'Thay phuộc giảm xóc', pricingType: PricingType.VEHICLE_SIZE, basePrice: 3000000 },
    { catIdx: 5, name: 'Cân chỉnh thước lái', pricingType: PricingType.FIXED, fixedPrice: 400000, basePrice: 400000 },
    // Cat 6: Sơn & Đồng
    { catIdx: 6, name: 'Sơn lại panel', pricingType: PricingType.FIXED, fixedPrice: 2000000, basePrice: 2000000 },
    { catIdx: 6, name: 'Gò nắn thân xe', pricingType: PricingType.LABOUR_PARTS, basePrice: 3500000 },
    // Cat 7: Chăm sóc
    { catIdx: 7, name: 'Vệ sinh nội thất toàn bộ', pricingType: PricingType.VEHICLE_SIZE, basePrice: 500000 },
  ];

  const sizeMultipliers: Record<VehicleSize, number> = {
    [VehicleSize.SMALL]: 1.0,
    [VehicleSize.MEDIUM]: 1.2,
    [VehicleSize.LARGE]: 1.4,
    [VehicleSize.SUV]: 1.5,
    [VehicleSize.TRUCK]: 1.6,
  };

  const services: any[] = [];
  for (const sd of serviceData) {
    const st = await prisma.service.create({
      data: {
        category_id: serviceCategories[sd.catIdx].id,
        name: sd.name,
        pricing_type: sd.pricingType,
        fixed_price: sd.fixedPrice || null,
        warranty_months: sd.catIdx === 0 ? 6 : (sd.catIdx === 1 || sd.catIdx === 2) ? 12 : sd.catIdx === 3 ? 6 : sd.catIdx === 4 ? 12 : 6,
      }
    });
    services.push(st);

    // VehicleSizePrices
    if (sd.pricingType === PricingType.VEHICLE_SIZE) {
      for (const size of Object.values(VehicleSize)) {
        await prisma.vehicleSizePrice.create({
          data: { service_id: st.id, vehicle_size: size, price: Math.round(sd.basePrice * sizeMultipliers[size]) }
        });
      }
    }
  }
  console.log('   ✅ 20 Services + VehicleSizePrices');

  // 2.6 JobTypes
  const jobTypeData = [
    { name: 'Sửa chữa cơ khí', rate: 150000 },
    { name: 'Sửa chữa điện - điện tử', rate: 180000 },
    { name: 'Sửa chữa gầm', rate: 140000 },
    { name: 'Sơn xe', rate: 200000 },
    { name: 'Đồng thân vỏ', rate: 170000 },
    { name: 'Chăm sóc nội thất', rate: 120000 },
    { name: 'Sửa chữa điều hòa', rate: 160000 },
    { name: 'Công việc tổng hợp', rate: 130000 },
  ];
  const jobTypes: any[] = [];
  for (const jt of jobTypeData) jobTypes.push(await prisma.jobType.create({ data: { name: jt.name } }));
  console.log('   ✅ 8 JobTypes');

  // 2.7 JobTemplates
  const jobTemplateData: { jtIdx: number; stIdx: number; name: string; hours: number }[] = [
    // Bảo dưỡng
    { jtIdx: 0, stIdx: 0, name: 'Xả và thay dầu máy', hours: 0.5 },
    { jtIdx: 0, stIdx: 0, name: 'Thay lọc dầu', hours: 0.3 },
    { jtIdx: 0, stIdx: 1, name: 'Kiểm tra và bảo dưỡng 10K', hours: 2.0 },
    { jtIdx: 0, stIdx: 2, name: 'Bảo dưỡng toàn diện 40K', hours: 4.0 },
    // Động cơ
    { jtIdx: 0, stIdx: 3, name: 'Kiểm tra hệ thống làm mát', hours: 1.5 },
    { jtIdx: 0, stIdx: 3, name: 'Thay bơm nước', hours: 2.5 },
    { jtIdx: 0, stIdx: 4, name: 'Tháo và thay bugi', hours: 1.0 },
    { jtIdx: 0, stIdx: 4, name: 'Thay bô bin đánh lửa', hours: 1.5 },
    { jtIdx: 0, stIdx: 5, name: 'Chẩn đoán lỗi OBD-II', hours: 1.0 },
    { jtIdx: 0, stIdx: 5, name: 'Thay dây đai cam', hours: 3.0 },
    // Hộp số
    { jtIdx: 0, stIdx: 6, name: 'Xả và thay dầu hộp số', hours: 1.0 },
    { jtIdx: 0, stIdx: 7, name: 'Tháo rã và đại tu hộp số', hours: 8.0 },
    { jtIdx: 0, stIdx: 8, name: 'Kiểm tra và sửa bộ ly hợp', hours: 4.0 },
    // Phanh
    { jtIdx: 2, stIdx: 9, name: 'Tháo và thay má phanh trước', hours: 1.0 },
    { jtIdx: 2, stIdx: 10, name: 'Thay đĩa phanh trước', hours: 1.5 },
    { jtIdx: 2, stIdx: 10, name: 'Thay đĩa phanh sau', hours: 1.5 },
    { jtIdx: 2, stIdx: 11, name: 'Xả khí và châm dầu phanh', hours: 0.5 },
    { jtIdx: 2, stIdx: 11, name: 'Kiểm tra tổng hệ thống phanh', hours: 1.0 },
    // Điện
    { jtIdx: 1, stIdx: 12, name: 'Tháo và lắp ắc quy mới', hours: 0.5 },
    { jtIdx: 1, stIdx: 13, name: 'Kiểm tra và sửa dây điện', hours: 2.0 },
    { jtIdx: 1, stIdx: 14, name: 'Tháo và thay máy phát điện', hours: 3.0 },
    // Gầm
    { jtIdx: 2, stIdx: 15, name: 'Thay phuộc giảm xóc trước', hours: 2.0 },
    { jtIdx: 2, stIdx: 15, name: 'Thay phuộc giảm xóc sau', hours: 2.0 },
    { jtIdx: 2, stIdx: 16, name: 'Cân chỉnh góc lái', hours: 1.0 },
    // Sơn đồng
    { jtIdx: 3, stIdx: 17, name: 'Sơn lại 1 panel', hours: 4.0 },
    { jtIdx: 4, stIdx: 18, name: 'Gò nắn cánh cửa', hours: 3.0 },
    { jtIdx: 4, stIdx: 18, name: 'Kéo nắn khung xe', hours: 5.0 },
    // Nội thất
    { jtIdx: 5, stIdx: 19, name: 'Hút bụi và vệ sinh cabin', hours: 1.5 },
    { jtIdx: 5, stIdx: 19, name: 'Giặt ghế và thảm', hours: 2.0 },
    { jtIdx: 5, stIdx: 19, name: 'Phủ nano nội thất', hours: 1.0 },
  ];

  const jobTemplates: any[] = [];
  for (const jd of jobTemplateData) {
    jobTemplates.push(await prisma.jobTemplate.create({
      data: {
        job_type_id: jobTypes[jd.jtIdx].id,
        service_id: services[jd.stIdx].id,
        name: jd.name,
        price: jd.hours * jobTypeData[jd.jtIdx].rate,
        estimated_hours: jd.hours,
        requires_qc: true,
      }
    }));
  }
  console.log('   ✅ 30 JobTemplates');

  // 2.8 InspectionTemplates + Items
  const inspTemplateData: { stIdx: number; type: InspectionTemplateType; name: string; items: string[] }[] = [
    // -------------------------------------------------------------
    // NHÓM 1: MẪU KIỂM TRA CHẨN ĐOÁN & ĐỊNH KỲ (INSPECTION)
    // -------------------------------------------------------------
    {
      stIdx: 1 /* Bảo dưỡng 10.000 km */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra bảo dưỡng định kỳ 10.000 km',
      items: [
        'Kiểm tra mức và chất lượng dầu động cơ, dầu phanh, nước làm mát',
        'Kiểm tra tình trạng lọc gió động cơ và lọc gió điều hòa',
        'Kiểm tra độ mòn má phanh và đĩa phanh 4 bánh',
        'Kiểm tra áp suất và độ mòn lốp xe, chiều sâu gai lốp',
        'Kiểm tra toàn bộ hệ thống đèn chiếu sáng, đèn xi-nhan và còi',
        'Kiểm tra các đăng, rô-tuyn, cao su giảm chấn gầm xe',
      ],
    },
    {
      stIdx: 2 /* Bảo dưỡng 40.000 km */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra bảo dưỡng cấp lớn 40.000 km',
      items: [
        'Kiểm tra tổng thể hệ thống truyền động và gầm bệ',
        'Kiểm tra tình trạng bugi, kim phun và bướm ga',
        'Kiểm tra độ ẩm dầu phanh và tình trạng dầu trợ lực lái',
        'Kiểm tra dây đai curoa tổng và các puli tăng đơ',
        'Kiểm tra hệ thống treo, giảm xóc và thanh cân bằng',
        'Kiểm tra bình ắc quy bằng máy đo chuyên dụng (CCA, điện áp)',
      ],
    },
    {
      stIdx: 3 /* Sửa chữa quá nhiệt động cơ */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán hệ thống làm mát & quá nhiệt',
      items: [
        'Kiểm tra áp suất nén buồng đốt và độ kín gioăng quy-lát',
        'Kiểm tra rò rỉ két nước, nắp két nước và bình nước phụ',
        'Kiểm tra hoạt động của van hằng nhiệt và bơm nước làm mát',
        'Kiểm tra hoạt động quạt tản nhiệt làm mát động cơ',
        'Kiểm tra cảm biến nhiệt độ nước làm mát (ECT Sensor)',
      ],
    },
    {
      stIdx: 4 /* Thay bugi & bô bin */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán hệ thống đánh lửa',
      items: [
        'Đọc mã lỗi đánh lửa chập chờn (Misfire P0300 - P0304)',
        'Kiểm tra điện trở và độ rò rỉ điện trên thân bô bin đánh lửa',
        'Kiểm tra màu sắc, khe hở và độ mòn điện cực bugi các máy',
        'Kiểm tra giắc cắm và đường dây điện tín hiệu kích hoạt bô bin',
      ],
    },
    {
      stIdx: 5 /* Sửa chữa động cơ bỏ máy */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán nguyên nhân bỏ máy động cơ',
      items: [
        'Đọc dữ liệu Freeze Frame và đếm số lần misfire từng máy',
        'Đo áp suất nén buồng đốt từng xylanh',
        'Kiểm tra lưu lượng phun và độ tơi của kim phun nhiên liệu',
        'Kiểm tra áp suất bơm xăng trên đường ống phân phối',
        'Kiểm tra rò rỉ đường ống chân không cổ hút động cơ',
      ],
    },
    {
      stIdx: 7 /* Đại tu hộp số */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán & rã hộp số',
      items: [
        'Kiểm tra mã lỗi điều khiển hộp số tự động TCM',
        'Kiểm tra chất lượng và mùi cháy khét của dầu hộp số cũ',
        'Kiểm tra độ mòn các lá bố, lá thép bộ ly hợp',
        'Kiểm tra tình trạng thân van thủy lực (Valve Body) và solenoid',
        'Kiểm tra khe hở các bánh răng hành tinh và biến mô',
      ],
    },
    {
      stIdx: 8 /* Sửa trượt số */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán hiện tượng trượt số',
      items: [
        'Đọc mã lỗi áp suất dầu hộp số và cảm biến tốc độ trục',
        'Thử nghiệm Stall Test để đánh giá độ bám của ly hợp',
        'Đo áp suất đường dầu chính tại các cổng kiểm tra thủy lực',
        'Kiểm tra độ mòn màng gioăng piston ép và sin phốt trục',
      ],
    },
    {
      stIdx: 11 /* Bảo dưỡng phanh tổng quát */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán hệ thống phanh tổng thể',
      items: [
        'Đo độ dày má phanh và đĩa phanh cả 4 bánh',
        'Kiểm tra độ ẩm và độ sôi của dầu phanh bằng bút đo',
        'Kiểm tra độ kín khít của cupen xilanh phanh và đường ống dầu',
        'Kiểm tra hành trình tự do của bàn đạp phanh và độ căng phanh tay',
        'Kiểm tra cảm biến tốc độ vòng quay bánh xe ABS',
      ],
    },
    {
      stIdx: 13 /* Sửa chữa hệ thống điện */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán hệ thống điện ô tô',
      items: [
        'Kiểm tra dòng rò tĩnh (Parasitic Drain) khi xe khóa cửa',
        'Kiểm tra hộp cầu chì, rơ-le và các giắc nối điện trung tâm',
        'Kiểm tra điện áp cấp nguồn và mass (GND) tại các hộp ECU',
        'Đọc mã lỗi mạng giao tiếp CAN-Bus / LIN-Bus',
        'Kiểm tra sụt áp trên cọc bình và cáp mass thân xe',
      ],
    },
    {
      stIdx: 15 /* Thay phuộc giảm xóc */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra chẩn đoán gầm và hệ thống treo',
      items: [
        'Kiểm tra rò rỉ dầu ty phuộc và tình trạng cao su tăm bông',
        'Kiểm tra độ rơ lắc bát bèo và bạc đạn xoay giảm xóc',
        'Kiểm tra cao su càng A, rô-tuyn cân bằng và rô-tuyn lái',
        'Kiểm tra tình trạng lò xo giảm xóc (nứt gãy, xẹp lún)',
      ],
    },
    {
      stIdx: 16 /* Cân chỉnh thước lái */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra góc đặt bánh xe và hệ thống lái',
      items: [
        'Kiểm tra độ rơ của thước lái và các khớp rô-tuyn lái',
        'Kiểm tra độ mòn không đều trên bề mặt lốp (vẹt trong, vẹt ngoài)',
        'Đo góc Camber, Caster và Toe ban đầu trên máy cân chỉnh laser',
        'Kiểm tra độ cân bằng động của mâm lốp',
      ],
    },
    {
      stIdx: 18 /* Gò nắn thân xe */,
      type: InspectionTemplateType.INSPECTION,
      name: 'Kiểm tra giám định biến dạng thân xe & panel',
      items: [
        'Đo đạc kích thước chéo và độ biến dạng khung sườn xe',
        'Đánh giá diện tích và độ sâu các vết móp méo panel',
        'Kiểm tra độ thẳng hàng của khe hở cửa, capo và cốp sau',
        'Kiểm tra tình trạng các điểm hàn bấm và keo chỉ zin',
      ],
    },

    // -------------------------------------------------------------
    // NHÓM 2: BỘ TIÊU CHUẨN NGHIỆM THU KCS XUẤT XƯỞNG (QC) - 20 DỊCH VỤ
    // -------------------------------------------------------------
    {
      stIdx: 0 /* Thay dầu máy */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay dầu máy',
      items: [
        'Mức dầu động cơ nằm giữa vạch Min-Max trên thước thăm',
        'Lọc dầu mới được siết đúng mô-men lực, gioăng cao su kín khít',
        'Bulong xả đáy các-te siết đủ lực và thay long-đen đệm mới',
        'Không có hiện tượng rò rỉ dầu dưới đáy các-te sau khi nổ máy 5 phút',
        'Đã dán tem nhắc nhở và reset mốc km thay dầu trên đồng hồ ODO',
      ],
    },
    {
      stIdx: 1 /* Bảo dưỡng 10.000 km */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Bảo dưỡng 10.000 km',
      items: [
        'Tất cả các mức dung dịch (dầu máy, nước mát, dầu phanh) đạt vạch Full',
        'Lọc gió động cơ và cabin sạch sẽ, lắp đúng chiều hướng gió',
        'Áp suất lốp 4 bánh và lốp dự phòng chuẩn thông số kỹ thuật (2.2 - 2.5 bar)',
        'Bulong 4 bánh xe được siết bằng cần cân lực đúng tiêu chuẩn',
        'Xe vận hành êm ái, phanh nhạy, không có đèn cảnh báo lỗi trên taplo',
        'Khoang động cơ và nội thất được vệ sinh sạch sẽ trước khi giao xe',
      ],
    },
    {
      stIdx: 2 /* Bảo dưỡng 40.000 km */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Bảo dưỡng 40.000 km',
      items: [
        'Hoàn tất thay mới toàn bộ dầu máy, dầu hộp số và dầu phanh đạt chuẩn',
        'Bugi mới được cân chỉnh khe hở điện cực và siết đủ lực',
        'Dây curoa có độ căng đạt tiêu chuẩn, puli quay êm không rơ lắc',
        'Góc đặt bánh xe và độ chụm đạt thông số xuất xưởng',
        'Động cơ nổ êm ở chế độ không tải (idle), vòng tua ổn định',
        'Thử phanh trên đường thử: xe dừng thẳng, không lệch lái, ABS phản hồi tốt',
      ],
    },
    {
      stIdx: 3 /* Sửa chữa quá nhiệt động cơ */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Sửa chữa quá nhiệt động cơ',
      items: [
        'Két nước làm mát kín tuyệt đối, đã xả e (air) hoàn toàn bọt khí',
        'Van hằng nhiệt mở đúng nhiệt độ quy định (82°C - 88°C)',
        'Quạt tản nhiệt đóng ngắt tự động đúng nhiệt độ cài đặt',
        'Chạy thử xe 30 phút: kim nhiệt độ duy trì ổn định ở vị trí giữa',
        'Không có dấu hiệu sôi nước, rò rỉ dung dịch hoặc hao hụt nước làm mát',
      ],
    },
    {
      stIdx: 4 /* Thay bugi & bô bin */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay bugi & bô bin',
      items: [
        'Toàn bộ bugi mới đúng chỉ số nhiệt và khoảng cách điện cực quy định',
        'Ren bugi được bôi mỡ chống kẹt và siết đúng mô-men lực tiêu chuẩn',
        'Bô bin đánh lửa lắp chắc chắn, giắc điện gài lẫy an toàn',
        'Động cơ khởi động nhạy, tăng tốc mượt mà, không còn hiện tượng giật cục',
        'Quét lại OBD-II: Xóa sạch mã lỗi misfire, thông số live-data ổn định',
      ],
    },
    {
      stIdx: 5 /* Sửa chữa động cơ bỏ máy */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Sửa chữa động cơ bỏ máy',
      items: [
        'Cân bằng công suất giữa các xylanh đạt độ đồng đều trên 95%',
        'Động cơ nổ êm dịu, không còn rung lắc thân xe ở dải tua cầm chừng',
        'Tăng ga đáp ứng tức thì, công suất động cơ phục hồi đạt chuẩn',
        'Khí thải không có mùi xăng sống, không ra khói đen hoặc khói xanh',
        'Lái thử thực tế trên đường: Thử tải leo dốc và đạp ga gấp đạt độ mượt mà',
      ],
    },
    {
      stIdx: 6 /* Thay dầu hộp số */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay dầu hộp số',
      items: [
        'Dầu hộp số đúng phẩm cấp tiêu chuẩn của nhà sản xuất (ATF/CVTF/MTF)',
        'Mức dầu hộp số đo chính xác ở nhiệt độ vận hành tiêu chuẩn (50°C - 60°C)',
        'Gioăng đáy các-te hộp số và bulong xả được làm kín, không rò rỉ',
        'Đã thực hiện reset/học lại giá trị dầu hộp số (TCM Adaptation Reset)',
        'Chuyển số thử tại chỗ (P-R-N-D): Chuyển số êm ái, không bị trễ hay giật mạnh',
      ],
    },
    {
      stIdx: 7 /* Đại tu hộp số */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Đại tu hộp số',
      items: [
        'Biến mô và các đĩa ma sát mới được lắp ráp đúng khe hở kỹ thuật',
        'Thân van (Valve Body) sạch tuyệt đối, các van điện từ đóng mở chính xác',
        'Chuyển số mượt mà từ số 1 đến số cao nhất khi chạy thử thực tế',
        'Khóa biến mô (Lock-up) kích hoạt đúng thời điểm ở dải tốc độ cao',
        'Không có tiếng hú, tiếng va đập bánh răng hay rò rỉ dầu sau 20km chạy thử',
      ],
    },
    {
      stIdx: 8 /* Sửa trượt số */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Sửa trượt số',
      items: [
        'Áp suất mạch dầu thủy lực đạt chuẩn ở mọi dải số và vòng tua',
        'Bắt khớp ly hợp tức thì khi sang số, loại bỏ hoàn toàn hiện tượng vọt tua máy',
        'Tăng tốc từ 0 - 80 km/h: Tỷ số truyền chuyển đổi mượt mà, không trượt',
        'Đọc dữ liệu cảm biến: Tốc độ trục sơ cấp và thứ cấp ăn khớp chính xác',
      ],
    },
    {
      stIdx: 9 /* Thay má phanh trước */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay má phanh trước',
      items: [
        'Má phanh mới đúng quy cách, lắp đúng chiều và đầy đủ phe cài chống ồn',
        'Đĩa phanh được vệ sinh sạch dầu mỡ, bề mặt tiếp xúc phẳng nhẵn',
        'Ắc suốt phanh (Caliper Slide Pins) được bôi mỡ silicon chịu nhiệt và di chuyển êm',
        'Mức dầu phanh trong bình chứa đạt vạch Max, không tràn',
        'Thử phanh dừng xe: Phanh ăn đều, êm ái, không có tiếng kêu rít kim loại',
      ],
    },
    {
      stIdx: 10 /* Thay đĩa phanh */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay đĩa phanh',
      items: [
        'Mặt bích moay-ơ được đánh sạch rỉ sét trước khi lắp đĩa phanh mới',
        'Độ đảo mặt đầu của đĩa phanh (Runout) nằm trong giới hạn cho phép (< 0.05mm)',
        'Bulong cùm phanh được siết đủ lực theo cẩm nang bảo dưỡng',
        'Bề mặt má phanh và đĩa phanh tiếp xúc đều trên toàn bộ diện tích',
        'Đạp phanh ở tốc độ 60 - 80 km/h: Vô lăng và bàn đạp phanh không bị rung lắc',
      ],
    },
    {
      stIdx: 11 /* Bảo dưỡng phanh tổng quát */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Bảo dưỡng phanh tổng quát',
      items: [
        'Toàn bộ cùm phanh 4 bánh được làm sạch bụi bố phanh và bôi mỡ chuyên dụng',
        'Dầu phanh mới được xả e (bleeding) triệt để, không còn bọt khí trong đường ống',
        'Lực phanh phân bổ cân bằng giữa các bánh xe (độ lệch < 8%)',
        'Phanh tay giữ xe đứng vững trên dốc nghiêng 20% ở nấc 5-7 răng',
        'Đèn cảnh báo phanh trên bảng đồng hồ tắt bình thường sau khi nổ máy',
      ],
    },
    {
      stIdx: 12 /* Thay bình ắc quy */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay bình ắc quy',
      items: [
        'Bình ắc quy mới đúng dung lượng (Ah), dòng khởi động (CCA) và kích thước cọc',
        'Khung gá giữ bình ắc quy được siết chặt, đệm cao su giảm chấn chắc chắn',
        'Cọc bình được làm sạch oxit, siết chặt và xịt mỡ bảo vệ chống ăn mòn',
        'Điện áp sạc từ máy phát đạt chuẩn (13.8V - 14.4V khi nổ máy)',
        'Đã khai báo/cài đặt bình ắc quy mới vào hệ thống quản lý năng lượng BMS của xe',
      ],
    },
    {
      stIdx: 13 /* Sửa chữa hệ thống điện */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Sửa chữa hệ thống điện',
      items: [
        'Các đường dây điện sửa chữa được bọc gen cách nhiệt và cố định gọn gàng',
        'Cầu chì thay thế đúng thông số ampe thiết kế, không câu móc tắt',
        'Toàn bộ thiết bị điện liên quan (đèn, gạt mưa, nâng hạ kính, khóa cửa) hoạt động hoàn hảo',
        'Dòng tiêu thụ tĩnh sau khi xe vào chế độ ngủ (Sleep Mode) đạt tiêu chuẩn',
        'Không còn mã lỗi điện tử lưu trong các hộp điều khiển',
      ],
    },
    {
      stIdx: 14 /* Thay máy phát điện */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay máy phát điện',
      items: [
        'Máy phát điện mới lắp đúng tâm puli và bulong chân máy siết đủ lực',
        'Dây curoa dẫn động có độ căng chuẩn, không bị trượt rít khi bật tải cao',
        'Cáp sạc chính B+ và giắc kích từ được kết nối chặt chẽ, chụp cao su bảo vệ kín',
        'Điện áp ngõ ra khi bật tải tối đa (đèn pha + điều hòa + sấy kính) duy trì trên 13.5V',
        'Đèn báo nạp ắc quy trên taplo tắt ngay sau khi động cơ khởi động',
      ],
    },
    {
      stIdx: 15 /* Thay phuộc giảm xóc */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Thay phuộc giảm xóc',
      items: [
        'Cụm giảm xóc mới đúng chủng loại, lò xo và bát bèo định vị đúng khớp',
        'Cao su tăm bông và chụp bụi phuộc nguyên vẹn, lắp chắc chắn',
        'Bulong ngỗng moay-ơ và ốc đầu ty giảm xóc siết đúng mô-men lực',
        'Chạy qua gờ giảm tốc: Thân xe dập tắt dao động nhanh chóng, không kêu lục cục',
        'Thước lái không bị lệch, góc camber bánh xe không bị sai lệch',
      ],
    },
    {
      stIdx: 16 /* Cân chỉnh thước lái */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Cân chỉnh thước lái',
      items: [
        'Áp suất lốp 4 bánh đã được hiệu chỉnh chuẩn trước khi lên bàn cân',
        'Góc Camber, Caster và Toe (độ chụm) 4 bánh đều nằm trong dải dung sai cho phép',
        'Vô lăng nằm chính giữa tuyệt đối khi xe chạy thẳng trên đường bằng',
        'Xe buông tay lái không bị nhao lái hoặc trôi xe sang một bên',
        'Vô lăng tự động trả lái mượt mà sau khi vào cua',
      ],
    },
    {
      stIdx: 17 /* Sơn lại panel */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Sơn lại panel',
      items: [
        'Bề mặt panel phẳng phiu, các đường gân chỉ thân xe liền lạc, mép khe hở đều',
        'Màu sơn khớp 100% với màu các chi tiết lân cận dưới ánh sáng tự nhiên và đèn kiểm tra',
        'Bề mặt sơn căng bóng, không bị da cam (orange peel), không bọt khí hay bụi sơn bám',
        'Độ dày lớp sơn và clear coat đạt tiêu chuẩn kỹ thuật (110 - 140 micromet)',
        'Các chi tiết che chắn (roong kính, nẹp mạ crom, đèn) sạch sẽ, không dính bụi sơn',
      ],
    },
    {
      stIdx: 18 /* Gò nắn thân xe */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Gò nắn thân xe',
      items: [
        'Vùng kim loại bị móp méo được kéo nắn phục hồi đúng biên dạng hình học nguyên bản',
        'Khe hở giữa các panel (cửa, tai vè, nắp capo) đều tăm tắp, đúng thông số khe hở zin (3.5 - 4.5mm)',
        'Đóng mở cửa/cốp nhẹ nhàng, chắc chắn, ron cao su kín khít không lọt nước',
        'Mặt trong panel được phủ sơn lót chống rỉ sét bảo vệ mối hàn/nắn',
        'Khung xương chịu lực (nếu có nắn) đảm bảo kích thước chéo chuẩn khung xe',
      ],
    },
    {
      stIdx: 19 /* Vệ sinh nội thất toàn bộ */,
      type: InspectionTemplateType.QC,
      name: 'KCS Nghiệm thu Vệ sinh nội thất toàn bộ',
      items: [
        'Ghế da/nỉ được giặt sạch sâu, không còn vết ố bẩn, da được dưỡng mềm mại',
        'Trần xe, sàn xe và thảm lót chân sạch bụi bẩn, không còn mùi ẩm mốc',
        'Bảng taplo, tapi cửa và các khe cửa gió điều hòa được lau sạch và khử khuẩn',
        'Toàn bộ các mặt kính bên trong xe trong suốt, không để lại vệt lau',
        'Khoang hành lý phía sau được hút bụi sạch sẽ và sắp xếp ngăn nắp',
      ],
    },
  ];

  const inspTemplates: any[] = [];
  const inspTemplateItems: any[][] = [];
  for (const itd of inspTemplateData) {
    const it = await prisma.inspectionTemplate.create({
      data: {
        service_id: services[itd.stIdx].id,
        template_type: itd.type,
        name: itd.name,
      }
    });
    inspTemplates.push(it);

    const items: any[] = [];
    for (let j = 0; j < itd.items.length; j++) {
      items.push(await prisma.inspectionTemplateItem.create({
        data: { template_id: it.id, name: itd.items[j], sort_order: j + 1 }
      }));
    }
    inspTemplateItems.push(items);
  }
  console.log(`   ✅ ${inspTemplates.length} InspectionTemplates + ${inspTemplateItems.reduce((acc, it) => acc + it.length, 0)} Items`);

  // 2.9 Suppliers
  const supplierData = [
    { code: 'NCC-001', name: 'Công ty TNHH Phụ tùng Toyota Việt Nam', taxCode: '0100778899', contact: 'Nguyễn Thanh Tâm', phone: '02838123456', address: 'KCN Long Bình, TP. Biên Hòa, Đồng Nai' },
    { code: 'NCC-002', name: 'Đại lý Honda Parts Sài Gòn', taxCode: '0301234567', contact: 'Trần Minh Hoàng', phone: '02838234567', address: '128 Nguyễn Văn Linh, Quận 7, TP.HCM' },
    { code: 'NCC-003', name: 'Nhà phân phối Bosch Việt Nam', taxCode: '0309876543', contact: 'Lê Quốc Dũng', phone: '02838345678', address: '364 Cộng Hòa, Quận Tân Bình, TP.HCM' },
    { code: 'NCC-004', name: 'Công ty vật tư ô tô Hòa Bình', taxCode: '0311223344', contact: 'Phạm Văn Tuấn', phone: '02838456789', address: '45 Quốc lộ 13, TP. Thủ Đức, TP.HCM' },
    { code: 'NCC-005', name: 'Nhà cung cấp phụ tùng BMW chính hãng', taxCode: '0312345678', contact: 'Võ Minh Khoa', phone: '02838567890', address: '80 Nguyễn Văn Trỗi, Quận Phú Nhuận, TP.HCM' },
    { code: 'NCC-006', name: 'Công ty TNHH Dầu nhớt Shell', taxCode: '0304455667', contact: 'Đặng Thị Hương', phone: '02838678901', address: 'Lầu 7, Tòa nhà Kumho, Quận 1, TP.HCM' },
    { code: 'NCC-007', name: 'Kho phụ tùng Đại Nam', taxCode: '0313344556', contact: 'Bùi Văn Phú', phone: '02838789012', address: '215 An Dương Vương, Quận 5, TP.HCM' },
    { code: 'NCC-008', name: 'Nhà phân phối Denso Việt Nam', taxCode: '0102233445', contact: 'Hoàng Minh Trí', phone: '02838890123', address: 'KCN Thăng Long, Đông Anh, Hà Nội' },
    { code: 'NCC-009', name: 'Công ty TNHH lốp xe Bridgestone', taxCode: '0305566778', contact: 'Huỳnh Văn Bảo', phone: '02838901234', address: 'Lầu 9, Báo Sài Gòn Giải Phóng, Quận 3, TP.HCM' },
    { code: 'NCC-010', name: 'Kho vật tư ô tô Phú Mỹ', taxCode: '0316677889', contact: 'Ngô Thị Lan', phone: '02838012345', address: '92 Nguyễn Hữu Cảnh, Quận Bình Thạnh, TP.HCM' },
  ];
  const suppliers: any[] = [];
  for (const sd of supplierData) {
    suppliers.push(await prisma.supplier.create({
      data: {
        code: sd.code,
        name: sd.name,
        tax_code: sd.taxCode,
        contact_person: sd.contact,
        phone: sd.phone,
        address: sd.address,
        email: `lienhe@${sd.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15)}.vn`,
      }
    }));
  }
  console.log('   ✅ 10 Suppliers');

  // ==========================================
  // 3. USERS & EMPLOYEES
  // ==========================================
  console.log('\n👤 [3/10] Tạo Users & Employees...');
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  // 3.1 Customers (30)
  const customers: any[] = [];
  for (let i = 0; i < 30; i++) {
    const name = CUSTOMER_NAMES[i];
    const emailName = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\s+/g, '.').toLowerCase();
    customers.push(await prisma.user.create({
      data: {
        email: `${emailName}${i + 1}@gmail.com`,
        phone: uniquePhone(),
        password_hash: passwordHash,
        full_name: name,
        address: `${randomBetween(1, 500)} Đường ${randomFrom(['Nguyễn Huệ', 'Lê Lợi', 'Hai Bà Trưng', 'Trần Hưng Đạo', 'Cách Mạng Tháng 8', 'Điện Biên Phủ', 'Võ Văn Tần', 'Nam Kỳ Khởi Nghĩa', 'Pasteur', 'Lý Tự Trọng'])}, ${randomFrom(['Quận 1', 'Quận 3', 'Quận 7', 'Quận Bình Thạnh', 'Quận Tân Bình', 'Quận Gò Vấp', 'Quận Phú Nhuận', 'TP. Thủ Đức'])}, TP.HCM`,
        roles: { create: { role_id: roleCustomer.id } }
      }
    }));
  }
  console.log('   ✅ 30 Customers');

  // 3.2 Staffs (20)
  const staffRoleMap: { roleObj: any; position: EmployeePosition }[] = [
    // 2 ADMIN
    { roleObj: roleAdmin, position: EmployeePosition.OTHER },
    { roleObj: roleAdmin, position: EmployeePosition.OTHER },
    // 2 MANAGER
    { roleObj: roleManager, position: EmployeePosition.OTHER },
    { roleObj: roleManager, position: EmployeePosition.OTHER },
    // 4 SA (Advisors)
    { roleObj: roleSA, position: EmployeePosition.ADVISOR },
    { roleObj: roleSA, position: EmployeePosition.ADVISOR },
    { roleObj: roleSA, position: EmployeePosition.ADVISOR },
    { roleObj: roleSA, position: EmployeePosition.ADVISOR },
    // 4 DESK_STAFF
    { roleObj: roleDeskStaff, position: EmployeePosition.OTHER },
    { roleObj: roleDeskStaff, position: EmployeePosition.OTHER },
    { roleObj: roleDeskStaff, position: EmployeePosition.OTHER },
    { roleObj: roleDeskStaff, position: EmployeePosition.OTHER },
    // 4 TECHNICIAN
    { roleObj: roleTechnician, position: EmployeePosition.TECHNICIAN },
    { roleObj: roleTechnician, position: EmployeePosition.TECHNICIAN },
    { roleObj: roleTechnician, position: EmployeePosition.TECHNICIAN },
    { roleObj: roleTechnician, position: EmployeePosition.TECHNICIAN },
    // 2 QC_STAFF (Technical)
    { roleObj: roleTechnician, position: EmployeePosition.QC_STAFF },
    { roleObj: roleTechnician, position: EmployeePosition.QC_STAFF },
    // 2 DETAILER (Technical)
    { roleObj: roleTechnician, position: EmployeePosition.DETAILER },
    { roleObj: roleTechnician, position: EmployeePosition.DETAILER },
  ];

  const staffs: any[] = [];
  const rolePrefixes = ['admin', 'admin', 'manager', 'manager', 'advisor', 'advisor', 'advisor', 'advisor', 'desk', 'desk', 'desk', 'desk', 'tech', 'tech', 'tech', 'tech', 'qc', 'qc', 'detail', 'detail'];
  for (let i = 0; i < 20; i++) {
    const name = STAFF_NAMES[i];
    const { roleObj, position } = staffRoleMap[i];
    staffs.push(await prisma.user.create({
      data: {
        email: `${rolePrefixes[i]}${i + 1}@carservice.com`,
        phone: uniquePhone(),
        password_hash: passwordHash,
        full_name: name,
        roles: { create: { role_id: roleObj.id } },
        employee: { create: { full_name: name, position } }
      },
      include: { employee: true }
    }));
  }

  // Helper references
  const advisors = staffs.filter((_, i) => staffRoleMap[i].position === EmployeePosition.ADVISOR);
  const technicians = staffs.filter((_, i) => staffRoleMap[i].position === EmployeePosition.TECHNICIAN);
  const qcStaffs = staffs.filter((_, i) => staffRoleMap[i].position === EmployeePosition.QC_STAFF);
  console.log('   ✅ 20 Staff Users + Employees');

  // 3.3 EmployeeSkills (Chỉ gán kỹ năng cho Kỹ thuật viên: TECHNICIAN, QC_STAFF, DETAILER)
  let empSkillCount = 0;
  const techPositions: EmployeePosition[] = [EmployeePosition.TECHNICIAN, EmployeePosition.DETAILER, EmployeePosition.QC_STAFF];
  const techStaffs = staffs.filter((_, i) =>
    techPositions.includes(staffRoleMap[i].position)
  );
  for (const staff of techStaffs) {
    if (!staff.employee) continue;
    const numSkills = randomBetween(2, 4);
    const skillIndices = new Set<number>();
    while (skillIndices.size < numSkills) skillIndices.add(randomBetween(0, skills.length - 1));
    for (const si of skillIndices) {
      await prisma.employeeSkill.create({ data: { employee_id: staff.employee.id, skill_id: skills[si].id } });
      empSkillCount++;
    }
  }
  console.log(`   ✅ ${empSkillCount} EmployeeSkills`);

  // ==========================================
  // 4. VEHICLES
  // ==========================================
  console.log('\n🚗 [4/10] Tạo Vehicles...');
  const vehicles: any[] = [];
  const sizeByModel: Record<string, VehicleSize> = {
    'Vios': VehicleSize.SMALL, 'City': VehicleSize.SMALL, 'Accent': VehicleSize.SMALL, 'Almera': VehicleSize.SMALL,
    'Camry': VehicleSize.MEDIUM, 'Civic': VehicleSize.MEDIUM, 'Seltos': VehicleSize.MEDIUM, 'C200': VehicleSize.MEDIUM,
    'Corolla Cross': VehicleSize.MEDIUM, '3 Series': VehicleSize.MEDIUM, 'HR-V': VehicleSize.MEDIUM, 'Creta': VehicleSize.MEDIUM, 'Territory': VehicleSize.MEDIUM,
    'Accord': VehicleSize.LARGE, 'E300': VehicleSize.LARGE, '5 Series': VehicleSize.LARGE, 'S-Class': VehicleSize.LARGE,
    'CR-V': VehicleSize.SUV, 'Tucson': VehicleSize.SUV, 'Santa Fe': VehicleSize.SUV, 'Fortuner': VehicleSize.SUV,
    'Sportage': VehicleSize.SUV, 'Everest': VehicleSize.SUV, 'GLC 200': VehicleSize.SUV, 'X3': VehicleSize.SUV,
    'X5': VehicleSize.SUV, 'X-Trail': VehicleSize.SUV, 'Sorento': VehicleSize.SUV, 'Carnival': VehicleSize.LARGE,
    'Innova': VehicleSize.LARGE, 'Land Cruiser': VehicleSize.SUV,
    'Ranger': VehicleSize.TRUCK, 'Navara': VehicleSize.TRUCK,
  };

  for (const cust of customers) {
    const numVehicles = randomBetween(1, 3);
    for (let j = 0; j < numVehicles; j++) {
      const makeData = randomFrom(VEHICLE_DATA);
      const modelData = randomFrom(makeData.models);
      const year = randomFrom(modelData.years);
      const size = sizeByModel[modelData.name] || VehicleSize.MEDIUM;

      vehicles.push(await prisma.vehicle.create({
        data: {
          customer_id: cust.id,
          license_plate: uniqueLicensePlate(),
          make: makeData.make,
          model: modelData.name,
          year,
          color: randomFrom(COLORS),
          vehicle_size: size,
        }
      }));
    }
  }
  console.log(`   ✅ ${vehicles.length} Vehicles`);

  // ==========================================
  // 5. INVENTORY
  // ==========================================
  console.log('\n📦 [5/10] Tạo Inventory...');

  // 5.1 InventoryItems (40)
  const itemData: { name: string; type: ItemType; uomIdx: number; selling: number; cost: number; onHand: number }[] = [
    // PART (20)
    { name: 'Lọc gió động cơ', type: ItemType.PART, uomIdx: 0, selling: 250000, cost: 150000, onHand: 80 },
    { name: 'Lọc dầu', type: ItemType.PART, uomIdx: 0, selling: 120000, cost: 70000, onHand: 120 },
    { name: 'Má phanh trước (bộ)', type: ItemType.PART, uomIdx: 1, selling: 800000, cost: 450000, onHand: 40 },
    { name: 'Má phanh sau (bộ)', type: ItemType.PART, uomIdx: 1, selling: 700000, cost: 400000, onHand: 35 },
    { name: 'Đĩa phanh trước', type: ItemType.PART, uomIdx: 0, selling: 1200000, cost: 750000, onHand: 20 },
    { name: 'Bugi Denso Iridium', type: ItemType.PART, uomIdx: 0, selling: 180000, cost: 100000, onHand: 200 },
    { name: 'Bô bin đánh lửa', type: ItemType.PART, uomIdx: 0, selling: 450000, cost: 280000, onHand: 30 },
    { name: 'Phuộc giảm xóc trước', type: ItemType.PART, uomIdx: 0, selling: 1800000, cost: 1100000, onHand: 15 },
    { name: 'Phuộc giảm xóc sau', type: ItemType.PART, uomIdx: 0, selling: 1600000, cost: 950000, onHand: 15 },
    { name: 'Bình ắc quy 12V 60Ah', type: ItemType.PART, uomIdx: 0, selling: 1800000, cost: 1200000, onHand: 25 },
    { name: 'Dây curoa cam', type: ItemType.PART, uomIdx: 0, selling: 350000, cost: 200000, onHand: 30 },
    { name: 'Bơm nước làm mát', type: ItemType.PART, uomIdx: 0, selling: 900000, cost: 550000, onHand: 10 },
    { name: 'Lọc gió điều hòa', type: ItemType.PART, uomIdx: 0, selling: 200000, cost: 100000, onHand: 80 },
    { name: 'Bầu lọc nhiên liệu', type: ItemType.PART, uomIdx: 0, selling: 300000, cost: 180000, onHand: 40 },
    { name: 'Rotuyn lái ngoài', type: ItemType.PART, uomIdx: 0, selling: 350000, cost: 200000, onHand: 20 },
    { name: 'Rotuyn lái trong', type: ItemType.PART, uomIdx: 0, selling: 300000, cost: 170000, onHand: 20 },
    { name: 'Cao su chân máy', type: ItemType.PART, uomIdx: 0, selling: 400000, cost: 250000, onHand: 15 },
    { name: 'Máy phát điện', type: ItemType.PART, uomIdx: 0, selling: 4500000, cost: 3000000, onHand: 5 },
    { name: 'Mô tơ nâng kính', type: ItemType.PART, uomIdx: 0, selling: 600000, cost: 380000, onHand: 8 },
    { name: 'Cần gạt mưa', type: ItemType.PART, uomIdx: 1, selling: 150000, cost: 80000, onHand: 60 },
    // CONSUMABLE (7)
    { name: 'Dầu máy 5W-30 (4L)', type: ItemType.CONSUMABLE, uomIdx: 5, selling: 450000, cost: 300000, onHand: 100 },
    { name: 'Dầu máy 5W-40 (4L)', type: ItemType.CONSUMABLE, uomIdx: 5, selling: 500000, cost: 330000, onHand: 80 },
    { name: 'Dầu hộp số ATF (1L)', type: ItemType.CONSUMABLE, uomIdx: 6, selling: 200000, cost: 130000, onHand: 60 },
    { name: 'Dầu phanh DOT4 (500ml)', type: ItemType.CONSUMABLE, uomIdx: 6, selling: 120000, cost: 70000, onHand: 50 },
    { name: 'Nước làm mát (5L)', type: ItemType.CONSUMABLE, uomIdx: 6, selling: 150000, cost: 90000, onHand: 40 },
    { name: 'Mỡ bôi trơn (1Kg)', type: ItemType.CONSUMABLE, uomIdx: 5, selling: 80000, cost: 50000, onHand: 30 },
    { name: 'Dung dịch rửa kính (1L)', type: ItemType.CONSUMABLE, uomIdx: 6, selling: 50000, cost: 25000, onHand: 50 },
    // CHEMICAL (5)
    { name: 'Dung dịch tẩy rửa động cơ', type: ItemType.CHEMICAL, uomIdx: 6, selling: 180000, cost: 100000, onHand: 20 },
    { name: 'Chất vệ sinh kim phun', type: ItemType.CHEMICAL, uomIdx: 6, selling: 250000, cost: 150000, onHand: 15 },
    { name: 'Sơn lót chống gỉ', type: ItemType.CHEMICAL, uomIdx: 6, selling: 350000, cost: 220000, onHand: 10 },
    { name: 'Keo dán kính', type: ItemType.CHEMICAL, uomIdx: 7, selling: 200000, cost: 120000, onHand: 12 },
    { name: 'Chất bảo vệ sơn', type: ItemType.CHEMICAL, uomIdx: 6, selling: 400000, cost: 250000, onHand: 8 },
    // ACCESSORY (8)
    { name: 'Bóng đèn pha H4', type: ItemType.ACCESSORY, uomIdx: 0, selling: 100000, cost: 50000, onHand: 40 },
    { name: 'Bóng đèn pha LED', type: ItemType.ACCESSORY, uomIdx: 0, selling: 500000, cost: 300000, onHand: 20 },
    { name: 'Gương chiếu hậu trái', type: ItemType.ACCESSORY, uomIdx: 0, selling: 800000, cost: 500000, onHand: 5 },
    { name: 'Gương chiếu hậu phải', type: ItemType.ACCESSORY, uomIdx: 0, selling: 800000, cost: 500000, onHand: 5 },
    { name: 'Tấm che nắng', type: ItemType.ACCESSORY, uomIdx: 0, selling: 200000, cost: 100000, onHand: 15 },
    { name: 'Thảm lót sàn (bộ)', type: ItemType.ACCESSORY, uomIdx: 1, selling: 350000, cost: 200000, onHand: 20 },
    { name: 'Bọc vô lăng da', type: ItemType.ACCESSORY, uomIdx: 0, selling: 250000, cost: 130000, onHand: 25 },
    { name: 'Nước hoa ô tô', type: ItemType.ACCESSORY, uomIdx: 0, selling: 150000, cost: 70000, onHand: 50 },
  ];

  // Mỗi itemData → 1 PartCategory (Master) + 1-2 InventoryItem (Variant theo hãng).
  // inventoryItems[i] luôn là variant chính của category i để giữ nguyên các mapping theo index bên dưới.
  const brandByType: Record<string, number[]> = {
    [ItemType.PART]: [0, 1, 2],       // Toyota OEM, Bosch, Denso
    [ItemType.CONSUMABLE]: [4, 5, 6], // Castrol, Mobil, Shell
    [ItemType.CHEMICAL]: [1, 6],      // Bosch, Shell
    [ItemType.ACCESSORY]: [0, 1],     // Toyota OEM, Bosch
  };
  const partCategories: any[] = [];
  const inventoryItems: any[] = [];
  const extraVariants: any[] = [];
  for (let i = 0; i < itemData.length; i++) {
    const d = itemData[i];
    const code = `PC-${String(i + 1).padStart(3, '0')}`;
    const category = await prisma.partCategory.create({
      data: { code, name: d.name, item_type: d.type, uom_id: catalogs.uom[d.uomIdx].id }
    });
    partCategories.push(category);

    const brands = brandByType[d.type];
    const primaryBrand = catalogs.brand[brands[i % brands.length]];
    inventoryItems.push(await prisma.inventoryItem.create({
      data: {
        part_category_id: category.id,
        sku: `VT-${String(i + 1).padStart(3, '0')}-A`,
        brand_id: primaryBrand.id,
        selling_price: d.selling,
        average_cost: d.cost,
        on_hand: d.onHand,
        reorder_level: Math.round(d.onHand * 0.2),
        warranty_months: d.type === ItemType.PART ? 12 : 6,
      }
    }));

    // Variant thứ 2 (hãng khác, giá khác) cho category chẵn
    if (i % 2 === 0) {
      const altBrand = catalogs.brand[brands[(i + 1) % brands.length]];
      const isLowStockSample = i >= 30; // Tạo 5 mã chạm/dưới định mức an toàn để demo cảnh báo nhập hàng
      extraVariants.push(await prisma.inventoryItem.create({
        data: {
          part_category_id: category.id,
          sku: `VT-${String(i + 1).padStart(3, '0')}-B`,
          brand_id: altBrand.id,
          selling_price: Math.round(d.selling * 1.15),
          average_cost: Math.round(d.cost * 1.15),
          on_hand: isLowStockSample ? 2 : Math.round(d.onHand / 2),
          reorder_level: isLowStockSample ? 8 : Math.round(d.onHand * 0.1),
          warranty_months: d.type === ItemType.PART ? 12 : 6,
        }
      }));
    }
  }
  console.log(`   ✅ ${partCategories.length} PartCategories, ${inventoryItems.length + extraVariants.length} InventoryItems`);

  // JobTemplateParts (liên kết job template với vật tư)
  const jtpMappings: { jtIdx: number; itemIdx: number; qty: number }[] = [
    { jtIdx: 0, itemIdx: 20, qty: 1 }, // Thay dầu -> Dầu máy
    { jtIdx: 1, itemIdx: 1, qty: 1 },  // Thay lọc dầu -> Lọc dầu
    { jtIdx: 2, itemIdx: 0, qty: 1 },  // Bảo dưỡng 10K -> Lọc gió
    { jtIdx: 2, itemIdx: 1, qty: 1 },  // Bảo dưỡng 10K -> Lọc dầu
    { jtIdx: 2, itemIdx: 20, qty: 1 }, // Bảo dưỡng 10K -> Dầu máy
    { jtIdx: 5, itemIdx: 11, qty: 1 }, // Thay bơm nước -> Bơm nước
    { jtIdx: 6, itemIdx: 5, qty: 4 },  // Thay bugi -> Bugi (4 cái)
    { jtIdx: 7, itemIdx: 6, qty: 4 },  // Thay bô bin -> Bô bin
    { jtIdx: 9, itemIdx: 10, qty: 1 }, // Thay dây đai cam -> Dây curoa cam
    { jtIdx: 10, itemIdx: 22, qty: 4 },// Thay dầu hộp số -> Dầu hộp số ATF
    { jtIdx: 13, itemIdx: 2, qty: 1 }, // Thay má phanh trước -> Má phanh trước
    { jtIdx: 14, itemIdx: 4, qty: 2 }, // Thay đĩa phanh -> Đĩa phanh
    { jtIdx: 16, itemIdx: 23, qty: 1 },// Xả dầu phanh -> Dầu phanh
    { jtIdx: 18, itemIdx: 9, qty: 1 }, // Thay ắc quy -> Bình ắc quy
    { jtIdx: 20, itemIdx: 17, qty: 1 },// Thay máy phát -> Máy phát
    { jtIdx: 21, itemIdx: 7, qty: 2 }, // Thay phuộc trước -> Phuộc trước
    { jtIdx: 22, itemIdx: 8, qty: 2 }, // Thay phuộc sau -> Phuộc sau
  ];
  for (const m of jtpMappings) {
    await prisma.jobTemplatePart.create({
      data: { job_template_id: jobTemplates[m.jtIdx].id, item_id: inventoryItems[m.itemIdx].id, default_quantity: m.qty }
    });
  }
  console.log(`   ✅ ${jtpMappings.length} JobTemplateParts`);

  // 5.2 GoodsReceipts + Items + StockMovements
  let grCount = 0;
  let smCount = 0;
  for (let i = 0; i < 15; i++) {
    const isOpening = i === 0;
    const receiptStatus =
      i === 13 ? GoodsReceiptStatus.DRAFT : i === 14 ? GoodsReceiptStatus.CANCELLED : GoodsReceiptStatus.POSTED;
    const taxRate = isOpening ? 0 : i % 2 === 0 ? 10 : 8;

    const gr = await prisma.goodsReceipt.create({
      data: {
        receipt_number: `GR-202611-${String(i + 1).padStart(3, '0')}`,
        supplier_id: isOpening ? null : suppliers[i % suppliers.length].id,
        receipt_type: isOpening ? ReceiptType.OPENING_STOCK : ReceiptType.PURCHASE,
        status: receiptStatus,
        reference_no: isOpening ? 'KK-DAUKY-2026' : `HD-VAT-00${120 + i}`,
        received_date: randomDate(60, 2),
        notes: isOpening
          ? 'Nhập số dư tồn kho đầu kỳ chuyển sang hệ thống mới'
          : receiptStatus === GoodsReceiptStatus.DRAFT
            ? 'Hàng mới giao tới kho, đang chờ thủ kho kiểm đếm số lượng thực tế'
            : `Nhập phụ tùng định kỳ đợt ${i} theo hợp đồng cung ứng`,
        cancel_reason: receiptStatus === GoodsReceiptStatus.CANCELLED ? 'Nhà cung cấp xuất sai quy cách mã phụ tùng trên hóa đơn VAT' : null,
        cancelled_at: receiptStatus === GoodsReceiptStatus.CANCELLED ? new Date() : null,
        created_by_id: staffs[2].id, // Manager
      }
    });
    grCount++;

    // Each receipt has 2-4 items
    const numItems = randomBetween(2, 4);
    const usedItemIds = new Set<number>();
    let subtotal = 0;
    let discountAmount = 0;

    for (let j = 0; j < numItems; j++) {
      let itemIdx: number;
      do { itemIdx = randomBetween(0, inventoryItems.length - 1); } while (usedItemIds.has(itemIdx));
      usedItemIds.add(itemIdx);

      const qty = randomBetween(10, 40);
      const unitCost = itemData[itemIdx].cost;
      const discountRate = !isOpening && j === 0 ? 5 : 0;
      const netUnitCost = unitCost * (1 - discountRate / 100);
      const lineTotal = qty * netUnitCost;
      const oldOnHand = Math.max(5, itemData[itemIdx].onHand - qty);
      const oldAvgCost = Math.round(unitCost * 0.96);
      const newAvgCost = Math.round((oldOnHand * oldAvgCost + qty * netUnitCost) / (oldOnHand + qty));

      subtotal += qty * unitCost;
      discountAmount += qty * unitCost * (discountRate / 100);

      await prisma.goodsReceiptItem.create({
        data: {
          receipt_id: gr.id,
          item_id: inventoryItems[itemIdx].id,
          quantity: qty,
          unit_cost: unitCost,
          discount_rate: discountRate,
          line_total: lineTotal,
          old_on_hand: oldOnHand,
          old_average_cost: oldAvgCost,
          new_average_cost: newAvgCost,
        }
      });

      if (receiptStatus === GoodsReceiptStatus.POSTED) {
        await prisma.stockMovement.create({
          data: {
            item_id: inventoryItems[itemIdx].id,
            movement_type: isOpening ? MovementType.OPENING : MovementType.RECEIPT,
            reference_type: ReferenceType.GOODS_RECEIPT,
            reference_id: gr.id,
            quantity: qty,
            unit_cost: netUnitCost,
            balance_after: itemData[itemIdx].onHand,
            notes: gr.notes,
            created_by_id: staffs[2].id,
          }
        });
        smCount++;
      }
    }

    const netSub = subtotal - discountAmount;
    const taxAmount = Math.round(netSub * (taxRate / 100));
    const grandTotal = Math.round(netSub + taxAmount);

    await prisma.goodsReceipt.update({
      where: { id: gr.id },
      data: {
        subtotal,
        discount_amount: discountAmount,
        tax_rate: taxRate,
        tax_amount: taxAmount,
        grand_total: grandTotal,
      }
    });
  }
  console.log(`   ✅ ${grCount} GoodsReceipts + ${smCount} StockMovements`);

  // 5.4 StockAdjustments
  for (let i = 0; i < 10; i++) {
    const statuses = [AdjustmentStatus.APPROVED, AdjustmentStatus.APPROVED, AdjustmentStatus.PENDING, AdjustmentStatus.REJECTED];
    const st = randomFrom(statuses);
    await prisma.stockAdjustment.create({
      data: {
        item_id: inventoryItems[randomBetween(0, inventoryItems.length - 1)].id,
        adjustment_quantity: randomBetween(-5, -1),
        reason: randomFrom(['Hàng hỏng trong kho', 'Kiểm kê chênh lệch', 'Hết hạn sử dụng', 'Mất mát', 'Sai số lượng nhập']),
        status: st,
        requested_by_id: staffs[randomBetween(8, 11)].id,
        approved_by_id: st !== AdjustmentStatus.PENDING ? staffs[randomBetween(2, 3)].id : null,
        approved_at: st !== AdjustmentStatus.PENDING ? new Date() : null,
        reject_reason: st === AdjustmentStatus.REJECTED ? 'Cần kiểm tra lại số lượng' : null,
      }
    });
  }
  console.log('   ✅ 10 StockAdjustments');

  // ==========================================
  // 6. APPOINTMENTS
  // ==========================================
  console.log('\n📅 [6/10] Tạo Appointments...');

  const appointmentStatuses: { status: AppointmentStatus; count: number }[] = [
    { status: AppointmentStatus.REQUESTED, count: 10 },
    { status: AppointmentStatus.CONFIRMED, count: 12 },
    { status: AppointmentStatus.RESCHEDULED, count: 5 },
    { status: AppointmentStatus.ARRIVED, count: 8 },
    { status: AppointmentStatus.CANCELLED, count: 5 },
  ];

  const cancelReasons = ['Khách đổi ý', 'Bận công việc', 'Chuyển xưởng khác', 'Tự sửa được rồi', 'Không liên lạc được'];
  const appointmentNotes = [
    'Khách yêu cầu làm nhanh', 'Lần đầu đến xưởng', 'Khách VIP - ưu tiên', 'Xe đang bị kêu phanh',
    'Cần kiểm tra tổng quát', 'Đặt lịch bảo dưỡng định kỳ', 'Xe mới mua, cần kiểm tra', 'Khách muốn chờ lấy xe trong ngày',
    null, null, null, null, // Some without notes
  ];

  const appointments: any[] = [];
  let apptIdx = 0;
  for (const { status, count } of appointmentStatuses) {
    for (let i = 0; i < count; i++) {
      const cust = customers[apptIdx % customers.length];
      const custVehicles = vehicles.filter(v => v.customer_id === cust.id);
      const veh = custVehicles.length > 0 ? randomFrom(custVehicles) : vehicles[apptIdx % vehicles.length];
      const adv = randomFrom(advisors);

      const scheduledDate = status === AppointmentStatus.ARRIVED
        ? randomDate(14, 0) // past 2 weeks
        : status === AppointmentStatus.CANCELLED
          ? randomDate(14, 0)
          : futureDate(randomBetween(1, 14)); // future

      const hours = randomBetween(8, 16);
      const scheduledTime = new Date(Date.UTC(1970, 0, 1, hours, randomFrom([0, 30]))); // VN business hours (08:00 - 16:30)

      const appt = await prisma.appointment.create({
        data: {
          customer_id: cust.id,
          vehicle_id: veh.id,
          scheduled_date: scheduledDate,
          scheduled_time: scheduledTime,
          status,
          cancel_reason: status === AppointmentStatus.CANCELLED ? randomFrom(cancelReasons) : null,
          notes: randomFrom(appointmentNotes),
          created_by_id: randomFrom([adv.id, null]),
        }
      });
      appointments.push(appt);

      // AppointmentServices (1-3 per appointment)
      const numServices = randomBetween(1, 3);
      const usedServiceIds = new Set<number>();
      for (let s = 0; s < numServices; s++) {
        let stIdx: number;
        do { stIdx = randomBetween(0, services.length - 1); } while (usedServiceIds.has(stIdx));
        usedServiceIds.add(stIdx);
        await prisma.appointmentService.create({
          data: { appointment_id: appt.id, service_id: services[stIdx].id }
        });
      }
      apptIdx++;
    }
  }
  console.log(`   ✅ ${appointments.length} Appointments + Services`);

  // ==========================================
  // 7. INTAKE RECORDS
  // ==========================================
  console.log('\n📝 [7/10] Tạo IntakeRecords...');

  const intakeData: { status: IntakeStatus; type: IntakeType; count: number }[] = [
    { status: IntakeStatus.QUEUED, type: IntakeType.WALK_IN, count: 3 },
    { status: IntakeStatus.QUEUED, type: IntakeType.TOW_IN, count: 2 },
    { status: IntakeStatus.QUEUED, type: IntakeType.APPOINTMENT, count: 1 },
    { status: IntakeStatus.CONVERTED, type: IntakeType.WALK_IN, count: 8 },
    { status: IntakeStatus.CONVERTED, type: IntakeType.APPOINTMENT, count: 5 },
    { status: IntakeStatus.CONVERTED, type: IntakeType.TOW_IN, count: 2 },
    { status: IntakeStatus.CANCELLED, type: IntakeType.WALK_IN, count: 3 },
    { status: IntakeStatus.CANCELLED, type: IntakeType.TOW_IN, count: 1 },
  ];

  const intakeRecords: any[] = [];
  let intakeIdx = 0;
  for (const { status, type, count } of intakeData) {
    for (let i = 0; i < count; i++) {
      const cust = customers[(intakeIdx + 5) % customers.length];
      const custVehicles = vehicles.filter(v => v.customer_id === cust.id);
      const veh = custVehicles.length > 0 ? randomFrom(custVehicles) : vehicles[intakeIdx % vehicles.length];
      const adv = randomFrom(advisors);

      const arrivedAt = status === IntakeStatus.QUEUED
        ? new Date(Date.now() - randomBetween(5, 60) * 60000) // within last hour
        : randomDate(30, 1);

      const ir = await prisma.intakeRecord.create({
        data: {
          customer_id: cust.id,
          vehicle_id: veh.id,
          intake_type: type,
          status,
          arrived_at: arrivedAt,
          tow_company: type === IntakeType.TOW_IN ? randomFrom(['Cứu hộ Sài Gòn', 'Cứu hộ 24h', 'Dịch vụ kéo xe Thành Phát']) : null,
          notes: randomFrom([null, 'Xe không nổ máy', 'Khách báo xe bị rung', 'Đang có tiếng kêu lạ', 'Khách muốn kiểm tra tổng quát']),
          created_by_id: adv.id,
        }
      });
      intakeRecords.push(ir);

      // IntakeServices
      const numServices = randomBetween(1, 2);
      const usedSvcIds = new Set<number>();
      for (let s = 0; s < numServices; s++) {
        let stIdx: number;
        do { stIdx = randomBetween(0, services.length - 1); } while (usedSvcIds.has(stIdx));
        usedSvcIds.add(stIdx);
        await prisma.intakeService.create({
          data: { intake_id: ir.id, service_id: services[stIdx].id }
        });
      }
      intakeIdx++;
    }
  }
  console.log(`   ✅ ${intakeRecords.length} IntakeRecords + Services`);

  // ==========================================
  // 8. FULL OPERATIONS FLOW (20 Work Orders)
  // ==========================================
  console.log('\n🔧 [8/10] Tạo Work Orders (full lifecycle)...');

  // WO status distribution
  const woStatuses: { status: WorkOrderStatus; count: number }[] = [
    { status: WorkOrderStatus.DRAFT, count: 2 },
    { status: WorkOrderStatus.IN_PLANNING, count: 2 },
    { status: WorkOrderStatus.PENDING_APPROVAL, count: 2 },
    { status: WorkOrderStatus.APPROVED, count: 2 },
    { status: WorkOrderStatus.IN_PROGRESS, count: 4 },
    { status: WorkOrderStatus.BILLING_REQUESTED, count: 2 },
    { status: WorkOrderStatus.FINANCIAL_CLEARED, count: 2 },
    { status: WorkOrderStatus.CLOSED, count: 4 },
  ];

  // Get CONVERTED intakes for WO linking
  const convertedIntakes = intakeRecords.filter(ir => ir.status === IntakeStatus.CONVERTED);
  const arrivedAppointments = appointments.filter(a => a.status === AppointmentStatus.ARRIVED);

  let woIndex = 0;
  let totalJobs = 0;
  let totalQuo = 0;
  let totalInv = 0;
  let totalPay = 0;
  let totalRelease = 0;

  for (const { status: woStatus, count } of woStatuses) {
    for (let i = 0; i < count; i++) {
      const custIdx = (woIndex * 3 + 2) % customers.length;
      const cust = customers[custIdx];
      const custVehicles = vehicles.filter(v => v.customer_id === cust.id);
      const veh = custVehicles.length > 0 ? custVehicles[0] : vehicles[woIndex % vehicles.length];
      const adv = advisors[woIndex % advisors.length];
      const tech = technicians[woIndex % technicians.length];
      const qc = qcStaffs[woIndex % qcStaffs.length];

      // Link to intake or appointment
      const linkedIntake = woIndex < convertedIntakes.length ? convertedIntakes[woIndex] : null;
      const linkedAppt = !linkedIntake && woIndex < arrivedAppointments.length ? arrivedAppointments[woIndex] : null;

      const sourceType = linkedAppt
        ? WorkOrderSourceType.APPOINTMENT
        : linkedIntake?.intake_type === IntakeType.TOW_IN
          ? WorkOrderSourceType.TOW_IN
          : WorkOrderSourceType.WALK_IN;

      const wo = await prisma.workOrder.create({
        data: {
          wo_number: `WO-${String(woIndex + 1).padStart(4, '0')}`,
          customer_id: cust.id,
          vehicle_id: veh.id,
          advisor_id: adv.id,
          source_type: sourceType,
          appointment_id: linkedAppt?.id || null,
          intake_record_id: linkedIntake?.id || null,
          status: woStatus,
          created_by_id: adv.id,
          created_at: randomDate(30, 1),
        }
      });

      // Chọn kịch bản ca bệnh logic cho WO này
      const scenario = CAR_SCENARIOS[woIndex % CAR_SCENARIOS.length];

      // ---- CHECKIN (all except DRAFT) ----
      if (woStatus !== WorkOrderStatus.DRAFT) {
        await prisma.checkIn.create({
          data: {
            work_order_id: wo.id,
            mileage: randomBetween(10000, 120000),
            fuel_level: randomFrom([FuelLevel.QUARTER, FuelLevel.HALF, FuelLevel.THREE_QUARTER, FuelLevel.FULL]),
            complaint: scenario.complaint,
            belongings: randomFrom([null, 'Túi xách trên ghế sau', 'Không có', 'Ô dù và áo mưa']),
            exterior_condition: scenario.exterior,
            status: CheckInStatus.CONFIRMED,
            evidence_urls: [DEFAULT_IMAGE],
            created_by_id: adv.id,
            confirmed_by_customer_id: cust.id,
            confirmed_at: new Date(),
          }
        });
      }

      // ---- WO SERVICES ----
      // Ưu tiên service chính từ kịch bản scenario.stIdx
      const primaryStIdx = scenario.stIdx;
      const numExtraServices = randomBetween(0, 1);
      const usedStIndices = [primaryStIdx];
      for (let extra = 0; extra < numExtraServices; extra++) {
        let randSt: number;
        do { randSt = randomBetween(0, services.length - 1); } while (usedStIndices.includes(randSt));
        usedStIndices.push(randSt);
      }

      const woServices: any[] = [];
      for (let s = 0; s < usedStIndices.length; s++) {
        const stIdx = usedStIndices[s];
        const svcStatus = woStatus === WorkOrderStatus.DRAFT || woStatus === WorkOrderStatus.IN_PLANNING
          ? ServiceStatus.PENDING
          : woStatus === WorkOrderStatus.IN_PROGRESS
            ? (s === 0 ? ServiceStatus.IN_PROGRESS : ServiceStatus.PENDING)
            : ServiceStatus.COMPLETED;

        const wos = await prisma.woService.create({
          data: {
            work_order_id: wo.id,
            service_id: services[stIdx].id,
            name: serviceData[stIdx].name,
            pricing_type: serviceData[stIdx].pricingType,
            status: svcStatus,
            sort_order: s + 1,
          }
        });
        woServices.push({ wos, stIdx });
      }

      // ---- JOBS (for IN_PLANNING and beyond) ----
      const allJobs: any[] = [];
      if (woStatus !== WorkOrderStatus.DRAFT) {
        for (const { wos, stIdx } of woServices) {
          // Find matching job templates
          const matchingJTs = jobTemplateData
            .map((jtd, idx) => ({ ...jtd, idx }))
            .filter(jtd => jtd.stIdx === stIdx)
            .slice(0, 2);

          if (matchingJTs.length === 0) {
            matchingJTs.push({ jtIdx: 7, stIdx, name: `Công việc cho ${serviceData[stIdx].name}`, hours: 1.5, idx: -1 });
          }

          for (const mjt of matchingJTs) {
            let jobStatus: JobStatus;
            if (woStatus === WorkOrderStatus.IN_PROGRESS) {
              jobStatus = randomFrom([JobStatus.IN_PROGRESS, JobStatus.PLANNED, JobStatus.COMPLETED]);
            } else if (([WorkOrderStatus.BILLING_REQUESTED, WorkOrderStatus.FINANCIAL_CLEARED, WorkOrderStatus.CLOSED] as WorkOrderStatus[]).includes(woStatus)) {
              jobStatus = JobStatus.PASSED;
            } else if (woStatus === WorkOrderStatus.PENDING_APPROVAL || woStatus === WorkOrderStatus.APPROVED) {
              jobStatus = JobStatus.COMPLETED;
            } else {
              jobStatus = JobStatus.PLANNED;
            }

            const job = await prisma.job.create({
              data: {
                wo_service_id: wos.id,
                job_type_id: jobTypes[mjt.jtIdx].id,
                job_template_id: mjt.idx >= 0 ? jobTemplates[mjt.idx].id : null,
                name: mjt.name,
                estimated_hours: mjt.hours,
                actual_hours: (jobStatus === JobStatus.COMPLETED || jobStatus === JobStatus.PASSED) ? mjt.hours + (Math.random() - 0.5) : null,
                status: jobStatus,
                result_notes: (jobStatus === JobStatus.COMPLETED || jobStatus === JobStatus.PASSED) ? 'Đã hoàn thành theo quy trình' : null,
                created_by_id: tech.id,
                started_at: jobStatus !== JobStatus.PLANNED ? randomDate(10, 2) : null,
                completed_at: (jobStatus === JobStatus.COMPLETED || jobStatus === JobStatus.PASSED) ? randomDate(2, 0) : null,
              }
            });
            allJobs.push(job);
            totalJobs++;

            // JobLabour
            await prisma.jobLabour.create({
              data: {
                job_id: job.id,
                job_type_id: jobTypes[mjt.jtIdx].id,
                employee_id: tech.employee?.id,
                description: `Thợ thực hiện: ${mjt.name}`,
                estimated_hours: mjt.hours,
                price: mjt.hours * jobTypeData[mjt.jtIdx].rate,
              }
            });

            // JobPart: Gán đúng vật tư theo kịch bản nếu là service chính
            const partIdx = (stIdx === scenario.stIdx && scenario.partItemIdx !== undefined)
              ? scenario.partItemIdx
              : randomBetween(0, 19);

            const createdPart = await prisma.jobPart.create({
              data: {
                job_id: job.id,
                item_id: inventoryItems[partIdx].id,
                status: (jobStatus === JobStatus.COMPLETED || jobStatus === JobStatus.PASSED)
                  ? PartAllocationStatus.USED
                  : jobStatus === JobStatus.IN_PROGRESS
                    ? PartAllocationStatus.ISSUED
                    : PartAllocationStatus.PLANNED,
                planned_quantity: (stIdx === scenario.stIdx && scenario.partQty) ? scenario.partQty : randomBetween(1, 2),
                issued_quantity: jobStatus !== JobStatus.PLANNED ? ((stIdx === scenario.stIdx && scenario.partQty) ? scenario.partQty : 1) : 0,
                unit_price: itemData[partIdx].selling,
              }
            });

            // Ghi nhận bút toán Xuất sửa chữa (ISSUE) vào Thẻ kho (StockMovement)
            const partQtyToIssue = Number(createdPart.issued_quantity) > 0 ? Number(createdPart.issued_quantity) : Number(createdPart.planned_quantity);
            if (partQtyToIssue > 0 && jobStatus !== JobStatus.PLANNED) {
              const currentInv = await prisma.inventoryItem.findUnique({ where: { id: inventoryItems[partIdx].id } });
              const currentStock = currentInv?.on_hand ?? 10;
              const newBalance = Math.max(0, currentStock - partQtyToIssue);
              await prisma.inventoryItem.update({
                where: { id: inventoryItems[partIdx].id },
                data: { on_hand: newBalance },
              });
              await prisma.stockMovement.create({
                data: {
                  item_id: inventoryItems[partIdx].id,
                  movement_type: MovementType.ISSUE,
                  reference_type: ReferenceType.JOB,
                  reference_id: job.id,
                  job_id: job.id,
                  job_part_id: createdPart.id,
                  quantity: -partQtyToIssue,
                  unit_cost: currentInv?.average_cost ?? itemData[partIdx].cost,
                  balance_after: newBalance,
                  notes: `Xuất cho công việc [${mjt.name}] · Lệnh sửa chữa #${wo.wo_number}`,
                  created_by_id: adv.id,
                  created_at: new Date(Date.now() - randomBetween(1, 10) * 86400000),
                },
              });
            }
          }
        }
      }

      // ---- INSPECTIONS & FINDINGS (IN_PLANNING and beyond) ----
      if (woStatus !== WorkOrderStatus.DRAFT && woStatus !== WorkOrderStatus.IN_PLANNING) {
        for (let si = 0; si < Math.min(woServices.length, 2); si++) {
          const { wos, stIdx } = woServices[si];
          const matchingIT = inspTemplates.find((_, idx) =>
            inspTemplateData[idx].type === InspectionTemplateType.INSPECTION &&
            inspTemplateData[idx].stIdx < services.length
          );

          if (matchingIT) {
            const matchIdx = inspTemplates.indexOf(matchingIT);
            const insp = await prisma.inspection.create({
              data: {
                work_order_id: wo.id,
                wo_service_id: wos.id,
                template_id: matchingIT.id,
                status: InspectionStatus.COMPLETED,
                created_by_id: tech.id,
              }
            });

            // InspectionResults
            for (const item of inspTemplateItems[matchIdx]) {
              await prisma.inspectionResult.create({
                data: {
                  inspection_id: insp.id,
                  template_item_id: item.id,
                  item_name: item.name,
                  result: randomFrom([InspectionResultValue.PASS, InspectionResultValue.PASS, InspectionResultValue.PASS, InspectionResultValue.FAIL, InspectionResultValue.MONITOR]),
                  notes: Math.random() > 0.7 ? 'Cần theo dõi thêm' : null,
                }
              });
            }

            // Finding: Match chính xác từ scenario nếu là service chính
            const findingDesc = (stIdx === scenario.stIdx) ? scenario.findingDesc : randomFrom(COMPLAINTS);
            const findingRec = (stIdx === scenario.stIdx) ? scenario.findingRec : randomFrom(DIAGNOSES);
            const findingMarker = (stIdx === scenario.stIdx) ? scenario.marker : MarkerType.OTHER;
            const findingSeverity = (stIdx === scenario.stIdx) ? scenario.severity : Severity.MEDIUM;

            const finding = await prisma.finding.create({
              data: {
                inspection_id: insp.id,
                status: allJobs.length > 0 ? FindingStatus.LINKED_TO_JOB : FindingStatus.NEW,
                description: findingDesc,
                severity: findingSeverity,
                recommendation: findingRec,
                evidence_urls: [DEFAULT_IMAGE],
                marker_type: findingMarker,
                created_by_id: tech.id,
              }
            });

            // Link finding to job tương ứng
            if (allJobs.length > 0) {
              await prisma.jobFinding.create({
                data: { job_id: allJobs[0].id, finding_id: finding.id }
              });
            }
          }
        }
      }

      // ---- QC RECORDS (IN_PROGRESS and beyond) ----
      if (([WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.BILLING_REQUESTED, WorkOrderStatus.FINANCIAL_CLEARED, WorkOrderStatus.CLOSED, WorkOrderStatus.RELEASED] as WorkOrderStatus[]).includes(woStatus)) {
        for (const { wos, stIdx } of woServices) {
          const qcResult = woStatus === WorkOrderStatus.IN_PROGRESS ? randomFrom([QcResult.PASS, QcResult.FAIL]) : QcResult.PASS;
          const qcTplIdx = inspTemplates.findIndex(
            (tpl) => tpl.service_id === services[stIdx].id && tpl.template_type === InspectionTemplateType.QC
          );
          const qcTpl = qcTplIdx >= 0 ? inspTemplates[qcTplIdx] : null;
          const qcTplItems = qcTplIdx >= 0 ? inspTemplateItems[qcTplIdx] : [];
          const qcr = await prisma.qcRecord.create({
            data: {
              wo_service_id: wos.id,
              template_id: qcTpl?.id ?? null,
              overall_result: qcResult,
              notes: qcResult === QcResult.FAIL ? 'Cần kiểm tra và sửa lại' : 'Đạt yêu cầu chất lượng',
              inspector_id: qc.id,
            }
          });

          if (qcTplItems.length > 0) {
            for (const [idx, tplItem] of qcTplItems.entries()) {
              await prisma.qcItem.create({
                data: {
                  qc_record_id: qcr.id,
                  template_item_id: tplItem.id,
                  item_name: tplItem.name,
                  result: qcResult === QcResult.FAIL && idx === 0 ? QcResult.FAIL : QcResult.PASS,
                  notes: null,
                }
              });
            }
          } else {
            // Fallback for services without an active QC template
            const qcItemNames = ['Kiểm tra chức năng', 'Kiểm tra ngoại quan', 'Kiểm tra an toàn', 'Kiểm tra rò rỉ'];
            for (const qcItemName of qcItemNames.slice(0, randomBetween(2, 4))) {
              await prisma.qcItem.create({
                data: {
                  qc_record_id: qcr.id,
                  item_name: qcItemName,
                  result: qcResult === QcResult.FAIL && qcItemName === 'Kiểm tra chức năng' ? QcResult.FAIL : QcResult.PASS,
                  notes: null,
                }
              });
            }
          }
        }
      }

      // ---- QUOTATIONS (PENDING_APPROVAL and beyond) ----
      if (([WorkOrderStatus.PENDING_APPROVAL, WorkOrderStatus.APPROVED, WorkOrderStatus.IN_PROGRESS, WorkOrderStatus.BILLING_REQUESTED, WorkOrderStatus.FINANCIAL_CLEARED, WorkOrderStatus.CLOSED, WorkOrderStatus.RELEASED] as WorkOrderStatus[]).includes(woStatus)) {
        const quoStatus = woStatus === WorkOrderStatus.PENDING_APPROVAL
          ? QuotationStatus.SENT
          : QuotationStatus.APPROVED;

        let subtotal = 0;
        const quoLines: { wo_service_id: number; line_type: LineType; description: string; quantity: number; price: number }[] = [];

        for (const { wos, stIdx } of woServices) {
          // PACKAGE line
          const price = serviceData[stIdx].basePrice;
          subtotal += price;
          quoLines.push({
            wo_service_id: wos.id,
            line_type: LineType.PACKAGE,
            description: serviceData[stIdx].name,
            quantity: 1,
            price,
          });
        }

        const taxRate = 0.1;
        const taxAmount = Math.round(subtotal * taxRate);
        const grandTotal = subtotal + taxAmount;

        const quo = await prisma.quotation.create({
          data: {
            work_order_id: wo.id,
            quotation_number: `QUO-${String(woIndex + 1).padStart(4, '0')}`,
            quotation_type: QuotationType.PRIMARY,
            status: quoStatus,
            subtotal,
            tax_rate: taxRate,
            tax_amount: taxAmount,
            grand_total: grandTotal,
            sent_at: new Date(),
            approved_at: quoStatus === QuotationStatus.APPROVED ? new Date() : null,
            approved_by_id: quoStatus === QuotationStatus.APPROVED ? cust.id : null,
            created_by_id: adv.id,
            lines: {
              create: quoLines.map((ql, idx) => ({
                wo_service_id: ql.wo_service_id,
                line_type: ql.line_type,
                description: ql.description,
                quantity: ql.quantity,
                snapshot_unit_price: ql.price,
                amount: ql.price * ql.quantity,
                sort_order: idx + 1,
              }))
            }
          }
        });
        totalQuo++;
      }

      // ---- INVOICES (BILLING_REQUESTED and beyond) ----
      if (([WorkOrderStatus.BILLING_REQUESTED, WorkOrderStatus.FINANCIAL_CLEARED, WorkOrderStatus.CLOSED, WorkOrderStatus.RELEASED] as WorkOrderStatus[]).includes(woStatus)) {
        let invSubtotal = 0;
        const invLines: { line_type: LineType; description: string; quantity: number; unit_price: number }[] = [];

        for (const { wos, stIdx } of woServices) {
          const price = serviceData[stIdx].basePrice;
          invSubtotal += price;
          invLines.push({
            line_type: LineType.PACKAGE,
            description: serviceData[stIdx].name,
            quantity: 1,
            unit_price: price,
          });
        }

        const taxAmt = Math.round(invSubtotal * 0.1);
        const totalAmt = invSubtotal + taxAmt;
        const isPaid = ([WorkOrderStatus.FINANCIAL_CLEARED, WorkOrderStatus.CLOSED, WorkOrderStatus.RELEASED] as WorkOrderStatus[]).includes(woStatus);

        const invStatus = isPaid ? InvoiceStatus.PAID : InvoiceStatus.ISSUED;
        const inv = await prisma.invoice.create({
          data: {
            work_order_id: wo.id,
            invoice_number: `INV-${String(woIndex + 1).padStart(4, '0')}`,
            status: invStatus,
            subtotal: invSubtotal,
            tax_amount: taxAmt,
            total_amount: totalAmt,
            amount_due: isPaid ? 0 : totalAmt,
            issued_at: new Date(),
            created_by_id: adv.id,
            lines: {
              create: invLines.map((il, idx) => ({
                line_type: il.line_type,
                description: il.description,
                quantity: il.quantity,
                unit_price: il.unit_price,
                amount: il.unit_price * il.quantity,
                sort_order: idx + 1,
              }))
            }
          }
        });
        totalInv++;

        // ---- PAYMENTS ----
        if (isPaid) {
          await prisma.payment.create({
            data: {
              invoice_id: inv.id,
              payment_method: randomFrom([PaymentMethod.CASH, PaymentMethod.QR_TRANSFER]),
              amount: totalAmt,
              transaction_ref: `TXN-${String(woIndex + 1).padStart(4, '0')}-${Date.now()}`,
              status: PaymentStatus.SUCCESS,
              paid_at: new Date(),
              received_by_id: staffs[randomBetween(8, 11)].id,
            }
          });
          totalPay++;
        }
      }

      // ---- VEHICLE RELEASE (CLOSED) ----
      if (woStatus === WorkOrderStatus.CLOSED) {
        await prisma.vehicleRelease.create({
          data: {
            work_order_id: wo.id,
            release_notes: randomFrom(['Xe đã sửa xong, bàn giao khách', 'Hoàn tất tất cả dịch vụ', 'Khách hài lòng, nhận xe']),
            released_by_id: adv.id,
            released_at: new Date(),
            confirmed_by_customer_id: cust.id,
            confirmed_at: new Date(),
          }
        });
        totalRelease++;
      }

      woIndex++;
    }
  }

  // ---- 2 HÓA ĐƠN TEST THANH TOÁN QR 5.000đ (ISSUED - CHỜ THANH TOÁN) ----
  const qrTestAdv = advisors[0] || staffs[0];
  for (let qIdx = 0; qIdx < 2; qIdx++) {
    const cust = customers[qIdx] || customers[0];
    const veh = vehicles.find((v) => v.customer_id === cust.id) || vehicles[0];
    const qrWo = await prisma.workOrder.create({
      data: {
        wo_number: `WO-QR-5K-${qIdx + 1}`,
        customer_id: cust.id,
        vehicle_id: veh.id,
        advisor_id: qrTestAdv.id,
        source_type: WorkOrderStatus ? WorkOrderSourceType.WALK_IN : WorkOrderSourceType.WALK_IN,
        status: WorkOrderStatus.BILLING_REQUESTED,
        created_by_id: qrTestAdv.id,
      },
    });
    const qrWos = await prisma.woService.create({
      data: {
        work_order_id: qrWo.id,
        service_id: services[0].id,
        name: `Kiểm tra nhanh & test thanh toán QR #${qIdx + 1}`,
        pricing_type: serviceData[0].pricingType,
        status: ServiceStatus.COMPLETED,
        sort_order: 1,
      },
    });
    await prisma.quotation.create({
      data: {
        work_order_id: qrWo.id,
        quotation_number: `QUO-QR-5K-${qIdx + 1}`,
        status: QuotationStatus.APPROVED,
        subtotal: 5000,
        tax_amount: 0,
        grand_total: 5000,
        created_by_id: qrTestAdv.id,
        approved_at: new Date(),
      },
    });
    await prisma.invoice.create({
      data: {
        work_order_id: qrWo.id,
        invoice_number: `INV-QR-5K-0${qIdx + 1}`,
        status: InvoiceStatus.ISSUED,
        subtotal: 5000,
        tax_amount: 0,
        total_amount: 5000,
        amount_due: 5000,
        issued_at: new Date(),
        notes: 'Hóa đơn 5.000đ dùng để test thanh toán SePay VietQR',
        created_by_id: qrTestAdv.id,
        lines: {
          create: [
            {
              line_type: LineType.PACKAGE,
              wo_service_id: qrWos.id,
              description: `Dịch vụ test thanh toán QR (${cust.full_name})`,
              quantity: 1,
              unit_price: 5000,
              amount: 5000,
              sort_order: 1,
            },
          ],
        },
      },
    });
    woIndex++;
    totalInv++;
  }

  console.log(`   ✅ ${woIndex} WorkOrders`);
  console.log(`   ✅ ${totalJobs} Jobs + Labours + Parts`);
  console.log(`   ✅ ${totalQuo} Quotations`);
  console.log(`   ✅ ${totalInv} Invoices`);
  console.log(`   ✅ ${totalPay} Payments`);
  console.log(`   ✅ ${totalRelease} VehicleReleases`);

  // ==========================================
  // 9. NOTIFICATIONS
  // ==========================================
  console.log('\n🔔 [9/10] Tạo Notifications...');

  const notifData: { type: NotificationType; title: string; message: string }[] = [
    { type: NotificationType.APPOINTMENT_CONFIRMED, title: 'Lịch hẹn đã xác nhận', message: 'Lịch hẹn của bạn đã được xác nhận. Vui lòng đến đúng giờ.' },
    { type: NotificationType.APPOINTMENT_CANCELLED, title: 'Lịch hẹn đã hủy', message: 'Lịch hẹn của bạn đã bị hủy. Liên hệ xưởng để biết thêm chi tiết.' },
    { type: NotificationType.CHECKIN_READY, title: 'Sẵn sàng tiếp nhận', message: 'Xe của bạn đã sẵn sàng để tiếp nhận. Vui lòng xác nhận biên bản.' },
    { type: NotificationType.QUOTATION_SENT, title: 'Báo giá đã gửi', message: 'Báo giá sửa chữa đã được gửi. Vui lòng xem và phê duyệt.' },
    { type: NotificationType.QUOTATION_APPROVED, title: 'Báo giá đã duyệt', message: 'Khách hàng đã phê duyệt báo giá. Bắt đầu thực hiện sửa chữa.' },
    { type: NotificationType.QUOTATION_REJECTED, title: 'Báo giá bị từ chối', message: 'Khách hàng đã từ chối báo giá. Cần trao đổi lại.' },
    { type: NotificationType.INVOICE_ISSUED, title: 'Hóa đơn đã xuất', message: 'Hóa đơn sửa chữa đã được xuất. Vui lòng thanh toán.' },
    { type: NotificationType.PAYMENT_SUCCESS, title: 'Thanh toán thành công', message: 'Thanh toán đã được ghi nhận. Cảm ơn quý khách.' },
    { type: NotificationType.VEHICLE_READY, title: 'Xe đã sẵn sàng bàn giao', message: 'Xe của bạn đã sửa xong. Vui lòng đến nhận xe.' },
    { type: NotificationType.BILLING_REQUEST, title: 'Yêu cầu thanh toán', message: 'Có yêu cầu thanh toán mới cần xử lý.' },
    { type: NotificationType.GENERAL, title: 'Chào mừng đến Car Service Center', message: 'Chào mừng bạn đến với hệ thống quản lý dịch vụ ô tô.' },
  ];

  let notifCount = 0;
  for (let i = 0; i < 50; i++) {
    const nd = notifData[i % notifData.length];
    const isStaffNotif = ([NotificationType.QUOTATION_APPROVED, NotificationType.QUOTATION_REJECTED, NotificationType.BILLING_REQUEST] as NotificationType[]).includes(nd.type);
    const userId = isStaffNotif ? staffs[randomBetween(0, 7)].id : customers[i % customers.length].id;
    const isRead = Math.random() > 0.5;

    await prisma.notification.create({
      data: {
        user_id: userId,
        notification_type: nd.type,
        title: nd.title,
        message: nd.message,
        entity_type: randomFrom(['WORK_ORDER', 'APPOINTMENT', 'QUOTATION', 'INVOICE', null]),
        entity_id: randomBetween(1, 20),
        is_read: isRead,
        read_at: isRead ? randomDate(5, 0) : null,
      }
    });
    notifCount++;
  }
  console.log(`   ✅ ${notifCount} Notifications`);

  // ==========================================
  // 10. AUDIT LOGS
  // ==========================================
  console.log('\n📋 [10/10] Tạo AuditLogs...');

  const auditData: { action: AuditAction; entityType: string }[] = [
    { action: AuditAction.CREATE, entityType: 'WORK_ORDER' },
    { action: AuditAction.CREATE, entityType: 'APPOINTMENT' },
    { action: AuditAction.STATUS_CHANGE, entityType: 'WORK_ORDER' },
    { action: AuditAction.STATUS_CHANGE, entityType: 'QUOTATION' },
    { action: AuditAction.UPDATE, entityType: 'CHECK_IN' },
    { action: AuditAction.UPDATE, entityType: 'WORK_ORDER' },
    { action: AuditAction.CREATE, entityType: 'INVOICE' },
    { action: AuditAction.STATUS_CHANGE, entityType: 'INVOICE' },
    { action: AuditAction.DELETE, entityType: 'APPOINTMENT' },
    { action: AuditAction.CREATE, entityType: 'QUOTATION' },
  ];

  for (let i = 0; i < 30; i++) {
    const ad = auditData[i % auditData.length];
    await prisma.auditLog.create({
      data: {
        user_id: staffs[randomBetween(0, 7)].id,
        action: ad.action,
        entity_type: ad.entityType,
        entity_id: randomBetween(1, 20),
        before_data: ad.action === AuditAction.STATUS_CHANGE ? { status: 'DRAFT' } : Prisma.JsonNull,
        after_data: ad.action === AuditAction.STATUS_CHANGE ? { status: 'IN_PROGRESS' } : Prisma.JsonNull,
        ip_address: `192.168.1.${randomBetween(10, 250)}`,
        user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    });
  }
  console.log('   ✅ 30 AuditLogs');

  // ==========================================
  // SUMMARY
  // ==========================================
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n🎉 ===== SEED HOÀN TẤT trong ${elapsed}s =====`);
  console.log('📊 Tổng kết:');
  console.log(`   - 5 Roles, 15 SystemCatalogs, 12 Skills`);
  console.log(`   - 30 Customers, 20 Staff/Employees`);
  console.log(`   - ${vehicles.length} Vehicles`);
  console.log(`   - 8 ServiceCategories, 20 Services, 8 JobTypes, 30 JobTemplates`);
  console.log(`   - ${inventoryItems.length} InventoryItems, 10 Suppliers`);
  console.log(`   - ${appointments.length} Appointments, ${intakeRecords.length} IntakeRecords`);
  console.log(`   - ${woIndex} WorkOrders (full lifecycle)`);
  console.log(`   - ${totalJobs} Jobs, ${totalQuo} Quotations, ${totalInv} Invoices, ${totalPay} Payments`);
  console.log(`   - ${totalRelease} VehicleReleases`);
  console.log(`   - ${notifCount} Notifications, 30 AuditLogs`);
}

main()
  .catch((e) => {
    console.error('❌ Seed thất bại:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
