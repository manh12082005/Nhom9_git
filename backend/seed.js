require("./config/loadEnv");

const mongoose = require("mongoose");

const User = require("./models/User");
const Category = require("./models/Category");
const Product = require("./models/Product");
const Cart = require("./models/Cart");
const Order = require("./models/Order");

const seedDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB!");

        // Xóa dữ liệu cũ để tạo lại dữ liệu mẫu
        await User.deleteMany({});
        await Category.deleteMany({});
        await Product.deleteMany({});
        await Cart.deleteMany({});
        await Order.deleteMany({});

        // Tạo tài khoản mẫu
        await User.create([
            {
                fullName: "Bloomify Admin",
                email: "admin@bloomify.com",
                password: "123456",
                role: "ADMIN",
                status: "ACTIVE"
            },
            {
                fullName: "Demo Customer",
                email: "customer@bloomify.com",
                password: "123456",
                role: "CUSTOMER",
                status: "ACTIVE"
            }
        ]);

        // Tạo danh mục
        const [vaseFlowers, finishedFlowers, eventFlowers] = await Category.create([
            { name: "Hoa thả bình", description: "Hoa tươi để cắm bình", status: "Active" },
            { name: "Hoa thành phẩm", description: "Các kiểu hoa được thiết kế sẵn", status: "Active" },
            { name: "Hoa sự kiện", description: "Hoa dành cho dịp lễ và sự kiện", status: "Active" }
        ]);

        const finishedFlowerCategories = await Category.create([
            { name: "Lẵng hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Kệ hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Bó hoa", parentCategory: finishedFlowers._id, status: "Active" },
            { name: "Giỏ hoa", parentCategory: finishedFlowers._id, status: "Active" }
        ]);

        const eventFlowerCategories = await Category.create([
            { name: "Lễ Tết", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Valentine", parentCategory: eventFlowers._id, status: "Active" },
            { name: "20/11", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Sinh nhật", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Khai trương", parentCategory: eventFlowers._id, status: "Active" },
            { name: "Chúc mừng", parentCategory: eventFlowers._id, status: "Active" }
        ]);

        // Tạo sản phẩm (52 ảnh riêng biệt, không trùng lặp: 39 hoa thành phẩm/thả bình/sự kiện + 13 hoa lẻ)
        await Product.create([
            {
                name: "Bó Cẩm Tú Cầu & Lan Hồ Điệp Trắng",
                description: "Bó hoa tinh khôi kết hợp cẩm tú cầu trắng và nhành lan hồ điệp trắng rủ mềm mại, gói giấy trắng kem kèm ruy băng lụa.",
                price: 1350000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1.jpg"
            },
            {
                name: "Bó Mao Lương Hồng & Rum Tím Đen",
                description: "Bó hoa nghệ thuật phối hợp mao lương hồng phớt, hoa rum tím đen, hoa loa kèn hồng và cỏ điểm, gói giấy trắng thanh lịch.",
                price: 890000,
                stock: 10,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[3]._id,
                image: "/uploads/BiNganHong.jpg"
            },
            {
                name: "Bó Cẩm Tú Cầu Hồng Pastel",
                description: "Bó cẩm tú cầu hồng phớt cỡ lớn gói giấy trắng nhiều lớp kèm nơ voan hồng dịu dàng.",
                price: 750000,
                stock: 12,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/BoCamTuHong.jpg"
            },
            {
                name: "Bó Cẩm Tú Cầu Xanh Dương",
                description: "Bó cẩm tú cầu xanh dương nổi bật với giấy gói đen sang trọng và ruy băng voan xanh cùng tông.",
                price: 820000,
                stock: 10,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[5]._id,
                image: "/uploads/CamTuXanh.jpg"
            },
            {
                name: "Giỏ Hoa Hồng Trắng & Lan Hồ Điệp",
                description: "Giỏ mây tròn đầy đặn với hoa hồng trắng phối lan hồ điệp trắng và hai chiếc nơ lụa trắng tinh tế.",
                price: 1250000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/GioHoaHong.jpg"
            },
            {
                name: "Lẵng Hoa Mẫu Đơn & Cẩm Tú Cầu Hồng",
                description: "Lẵng hoa bình sứ trắng phối hợp mẫu đơn hồng, cẩm tú cầu hồng, rum hồng và lan hồ điệp trắng kèm nơ lụa trắng.",
                price: 1650000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[0]._id,
                image: "/uploads/Peoly.jpg"
            },
            {
                name: "Bó Hoa Mẫu Đơn Hồng Phớt",
                description: "Bó 5 cành mẫu đơn hồng phớt nở tròn đều, gói giấy kem tối giản buộc dây thừng mộc mạc.",
                price: 680000,
                stock: 12,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/Peony.jpg"
            },
            {
                name: "Bó Cẩm Tú Cầu & Hồng Chùm Kem Hồng",
                description: "Bó hoa kích thước lớn kết hợp cẩm tú cầu hồng tím nhạt và hoa hồng chùm kem hồng, gói giấy hồng pastel dịu mắt.",
                price: 1150000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/Valatine.jpg"
            },
            {
                name: "Bó Hoa Diên Vĩ Trắng & Phi Yến Tím",
                description: "Bó hoa phong cách tự nhiên kết hợp hoa diên vĩ trắng, phi yến tím, tú cầu xanh cốm, rum cam và lá khói mềm mại.",
                price: 1150000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864810_65825131998136103_5756597999500231213_2ff5b7a0f38de553ea55b118fca5dd28.jpg"
            },
            {
                name: "Bó Hoa Hồng Phấn & Lan Hồ Điệp Trắng",
                description: "Bó hoa tròn đầy sang trọng với hàng chục bông hồng phấn kết hợp lan hồ điệp trắng nổi bật trên nền giấy gói trắng.",
                price: 1650000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172864830_65825131998136103_5756597999500231213_f329f121c037ec3a808676a2be5df5cb.jpg"
            },
            {
                name: "Giỏ Hoa Mao Lương & Tulip Hồng",
                description: "Giỏ hoa quai xách tông hồng ngọt ngào với hoa mao lương, hồng chùm pastel và tulip hồng, lót giấy trắng buộc dây cói.",
                price: 980000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864853_65825131998136103_5756597999500231213_652c3e0ae4c4358b6c934d6c038b18e7.jpg"
            },
            {
                name: "Lẵng Hoa Mẫu Đơn Trắng & Hồ Điệp Hồng",
                description: "Lẵng hoa hộp tròn tông trắng hồng thanh nhã gồm mẫu đơn kem trắng, lan hồ điệp hồng phớt, cẩm tú cầu và cát tường.",
                price: 1450000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[0]._id,
                image: "/uploads/1797172864873_65825131998136103_5756597999500231213_656fef7a22e9fe02827c7981521fab1b.jpg"
            },
            {
                name: "Giỏ Cẩm Tú Cầu Hồng & Tulip",
                description: "Giỏ đan mây tròn đầy đặn kết hợp cẩm tú cầu hồng nhạt, hồng đậm và những nụ tulip hồng dịu dàng.",
                price: 1100000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864888_65825131998136103_5756597999500231213_eb8ad78a440a57e67375a208602f9f04.jpg"
            },
            {
                name: "Hộp Hoa Cẩm Tú Cầu Tím Hồng & Tulip",
                description: "Hộp hoa trụ kem thanh lịch phối cẩm tú cầu hồng tím chuyển sắc và nụ tulip hồng phấn, thắt nơ ruy băng lụa trắng.",
                price: 1200000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797172864902_65825131998136103_5756597999500231213_ed086af77fc4c411f7403854f3093f6d.jpg"
            },
            {
                name: "Giỏ Hoa Cát Tường Trắng & Thanh Tú Xanh",
                description: "Giỏ mây hoa cát tường trắng phối lan hồ điệp trắng và điểm hoa xanh nhạt thanh mát, thắt nơ lụa xanh bạc hà.",
                price: 950000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864917_65825131998136103_5756597999500231213_2ab0a73a0a30e40c37f2ecbd44080548.jpg"
            },
            {
                name: "Giỏ Hoa Hồng Tím Khói",
                description: "Giỏ hoa hồng màu tím khói nhập khẩu xếp vòm tròn đầy đặn, điểm nhấn bằng chiếc nơ voan kem thanh lịch.",
                price: 1350000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797172864932_65825131998136103_5756597999500231213_b01a173a611dababbc77afb0d10672a7.jpg"
            },
            {
                name: "Giỏ Hoa Tú Cầu & Tulip Hồng Phấn",
                description: "Giỏ mây kết hợp cẩm tú cầu trắng hồng và những bông tulip hồng kem dịu ngọt, điểm xuyết ruy băng lụa hồng mềm mại.",
                price: 1350000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[3]._id,
                image: "/uploads/1797172864946_65825131998136103_5756597999500231213_ae7bd7507ef371e8051ff1bcf6a87370.jpg"
            },
            {
                name: "Giỏ Hoa Cẩm Tú Cầu & Bóng Tim Sinh Nhật",
                description: "Giỏ hoa cẩm tú cầu trắng hồng kem đầy đặn kèm nơ hồng và bóng bay hình tim ngọt ngào, thích hợp tặng sinh nhật.",
                price: 1500000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[3]._id,
                image: "/uploads/1797172864961_65825131998136103_5756597999500231213_8c3e395fb9a6b2c7a66fd983389dd6d7.jpg"
            },
            {
                name: "Giỏ Hoa Hồng Đỏ Trái Tim Valentine",
                description: "Thiết kế hình trái tim nổi bật với hoa hồng đỏ thắm ở trung tâm, viền ngoài bằng cẩm tú cầu hồng phấn và nơ lụa kem.",
                price: 1800000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[1]._id,
                image: "/uploads/1797172864977_65825131998136103_5756597999500231213_7070f36ce426e3c7c3ed00ba63ac965d.jpg"
            },
            {
                name: "Giỏ Hoa Mao Lương Trắng & Tulip Pastel",
                description: "Giỏ hoa quai xách tông trắng hồng phấn nhẹ nhàng từ hoa mao lương, hồng chùm và tulip, phù hợp tri ân và chúc mừng.",
                price: 1250000,
                stock: 7,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[2]._id,
                image: "/uploads/1797172864994_65825131998136103_5756597999500231213_c02d9c2a9cb0858b305ccda92214e895.jpg"
            },
            {
                name: "Bó Hoa Ly Kép Hồng Viền Tươi",
                description: "Bó hoa ly kép cánh hồng phớt rực rỡ kết hợp lá xanh tươi, gói giấy kem phối vải bố và dây cói tinh tế.",
                price: 1400000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[4]._id,
                image: "/uploads/1797172865009_65825131998136103_5756597999500231213_e4b7d0be23cb1ab7af2ed60f92ca9ab1.jpg"
            },
            {
                name: "Bó Hoa Mao Lương & Hồng Juliet Pastel",
                description: "Bó hoa tông hồng kem ngọt ngào phối hợp mao lương, hoa hồng vườn, đậu thơm và lan hồ điệp hồng nhạt gói giấy kem.",
                price: 1180000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[2]._id,
                image: "/uploads/1797172865024_65825131998136103_5756597999500231213_d4ba22f043232202284cf5a371898f43.jpg"
            },
            {
                name: "Bình Hoa Rum Tím & Hồng Trắng Nghệ Thuật",
                description: "Bình gốm cắm hoa nghệ thuật kết hợp hoa rum tím, hồng trắng, thược dược kem, hoa hành tím và lá xanh bay bổng.",
                price: 1750000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797172865039_65825131998136103_5756597999500231213_bc9772bfee5cf6de948fa928162be7e7.jpg"
            },
            {
                name: "Kệ Hoa Protea Trắng Bạc Hiện Đại",
                description: "Kệ hoa thiết kế hiện đại trên chân gỗ tự nhiên, kết hợp cẩm tú cầu trắng, hoa protea vàng nhạt, lan hồ điệp trắng và lá điểm ánh bạc.",
                price: 2200000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[1]._id,
                image: "/uploads/876711398_2001789651159982_6293686188931836244_n.jpg"
            },
            {
                name: "Kệ Hoa Khai Trương Đỏ Trắng",
                description: "Kệ hoa chúc mừng khai trương tông đỏ trắng nổi bật với đồng tiền đỏ, cẩm tú cầu đỏ, hoa dền rủ và lan hồ điệp trắng trên khung gỗ đen.",
                price: 1950000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[1]._id,
                image: "/uploads/905198672_2016655389673408_8738975194415607289_n.jpg"
            },
            {
                name: "Lẵng Hoa Mẫu Đơn Hồng Pastel",
                description: "Lẵng hoa mẫu đơn hồng phớt kết hợp đậu thơm trắng dịu dàng trong bình sứ trắng chân cao kèm ruy băng lụa.",
                price: 1450000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: finishedFlowerCategories[0]._id,
                image: "/uploads/938104571_2048354406503506_5662470305981008734_n.jpg"
            },
            {
                name: "Bình Hoa Lan Tím & Cẩm Tú Cầu Xanh Cốm",
                description: "Bình sứ trắng chân cao cắm cẩm tú cầu xanh cốm phối lan tím rực rỡ, dền rủ đỏ tím và cúc cầu nhỏ tạo dáng bay bổng.",
                price: 1850000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811607_65825131998136103_5756597999500231213_5db882e0dccdfc7ae9c9d86eb9007658.jpg"
            },
            {
                name: "Bình Hoa Hồng Phấn & Cúc Ping Pong Vàng",
                description: "Bình gốm nghệ thuật kết hợp hoa hồng phấn, cát tường tím hồng, cúc ping pong vàng, lan vũ nữ vàng và cúc họa mi tươi tắn.",
                price: 1650000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811615_65825131998136103_5756597999500231213_688c7dc7bd077ab2f9c81370d859074f.jpg"
            },
            {
                name: "Bình Hoa Hồng Vàng & Thược Dược Tím",
                description: "Bình gốm kem phối sắc rực rỡ với hoa hồng vàng, thược dược tím hồng, thanh anh tím xanh, phi yến tím và lan vũ nữ.",
                price: 1750000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811617_65825131998136103_5756597999500231213_f9a6152097ddf578f04bfc7071c8a3f3.jpg"
            },
            {
                name: "Bình Hoa Tú Cầu Tím Xanh & Rum Đen",
                description: "Bình gốm trắng tròn cắm cẩm tú cầu tím xanh, cúc đại đóa tím, hoa rum tím đen, phi yến xanh và hoa hồng kem sang trọng.",
                price: 1900000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811622_65825131998136103_5756597999500231213_4ea0bfb7057f086d477fe20e858d938b.jpg"
            },
            {
                name: "Bình Thủy Tinh Phi Yến Tím & Hồng Pastel",
                description: "Bình thủy tinh chân cao cắm hoa phi yến tím, hoa hồng tím phấn, thược dược hồng, rum tím, tú cầu xanh cốm và cúc họa mi.",
                price: 1800000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811626_65825131998136103_5756597999500231213_78315f74184e412a83291c9745e097ef.jpg"
            },
            {
                name: "Bình Hoa Thược Dược Hồng & Phi Yến Tím Xanh",
                description: "Bình gốm tròn phối hợp thược dược hồng phấn, cẩm tú cầu xanh tím, hoa hồng kem, phi yến tím và thanh anh mềm mại.",
                price: 1850000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797302811630_65825131998136103_5756597999500231213_53cc146aaaef58e9e9a1996fcac203b7.jpg"
            },
            {
                name: "Hoa Rum Vàng (Calla Lily Vàng)",
                description: "Cành hoa rum (calla lily) vàng rực rỡ, cánh hoa uốn lượn mềm mại, phù hợp làm điểm nhấn tươi sáng.",
                price: 45000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609311_65825131998136103_5756597999500231213_ea56785494d19cf7ff5c17c72d82a988.jpg"
            },
            {
                name: "Hoa Gừng Tổ Ong Cam Vàng",
                description: "Cành hoa gừng tổ ong tông vàng cam độc đáo với cấu trúc xếp lớp lạ mắt, giữ tươi lâu.",
                price: 65000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 40,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609317_65825131998136103_5756597999500231213_79102aa61c5ec9e6c3b08e9c583a84e1.jpg"
            },
            {
                name: "Cành Quả Đỏ Thiên Trúc",
                description: "Cành quả đỏ thiên trúc sai trĩu hạt đỏ xen xanh tự nhiên, thích hợp phối điểm tạo chiều sâu cho bó hoa.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 45,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609329_65825131998136103_5756597999500231213_a381c6fe4f1f457f8434fc2c389bc0d5.jpg"
            },
            {
                name: "Hoa Thủy Tiên Kép Trắng Nhụy Vàng",
                description: "Cành hoa thủy tiên kép cánh trắng ngà nhụy vàng cam thơm dịu, mang vẻ đẹp thanh tao nhẹ nhàng.",
                price: 40000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609334_65825131998136103_5756597999500231213_55a9acb9a1d2c933a0b72df33c0d118b.jpg"
            },
            {
                name: "Hoa Clematis Tím Nhạt",
                description: "Cành hoa clematis tím lilac cánh sao thanh mảnh, tạo nét bay bổng nghệ thuật khi phối bó.",
                price: 60000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 40,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609339_65825131998136103_5756597999500231213_9814cae7f39eba7a4848ba7cfa252299.jpg"
            },
            {
                name: "Hoa Ren Trắng",
                description: "Cành hoa ren trắng nhỏ li ti kết tán xòe nhẹ nhàng kèm nụ xanh mướt, giúp bó hoa tự nhiên và mềm mại.",
                price: 35000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 60,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303609346_65825131998136103_5756597999500231213_a8c4c5c4d7e7fefb3dd670eb72d28f78.jpg"
            },
            {
                name: "Hoa Tulip Trắng",
                description: "Cành hoa tulip trắng tinh khôi dáng búp thanh lịch cùng lá xanh mướt.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303628533_65825131998136103_5756597999500231213_bcfd5c3fdb47f6fcfb812884abef4aee.jpg"
            },
            {
                name: "Hoa Tulip Cánh Nhọn Hồng Kem",
                description: "Cành hoa tulip hồng kem viền cánh nhọn duyên dáng, sắc hoa dịu nhẹ tinh tế.",
                price: 60000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303638750_65825131998136103_5756597999500231213_1ace0952f8736c17d47e40b02ea6212d.jpg"
            },
            {
                name: "Hoa Mao Lương Cánh Bướm Trắng Kem",
                description: "Cành mao lương cánh bướm trắng kem nhụy xanh nhẹ, cánh hoa mỏng mịn bay bổng.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303646955_65825131998136103_5756597999500231213_71b6320b5e08629ff65ef7186ee95cb4.jpg"
            },
            {
                name: "Hoa Mao Lương Đỏ Cam",
                description: "Cành mao lương nhiều lớp cánh màu đỏ cam rực rỡ, bông tròn đầy nổi bật.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303646965_65825131998136103_5756597999500231213_b63580b2b9a88bc12cabe9011fa67fa8.jpg"
            },
            {
                name: "Hoa Mao Lương Vàng Tươi",
                description: "Cành mao lương vàng tươi rạng rỡ với từng lớp cánh xếp dày đều đặn.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303646968_65825131998136103_5756597999500231213_0dd8eba052fe43dd691f4e51f7eec1ce.jpg"
            },
            {
                name: "Hoa Mao Lương Cánh Bướm Hồng Đậm",
                description: "Cành mao lương cánh bướm hồng đậm nhiều nụ xanh, cánh hoa mỏng mịn tươi tắn.",
                price: 55000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 50,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303646958_65825131998136103_5756597999500231213_b90746e57e32634baaf879b6be122635.jpg"
            },
            {
                name: "Hoa Cẩm Tú Cầu Hồng Phớt (Cành Lẻ)",
                description: "Cành hoa cẩm tú cầu hồng phớt bông lớn tròn đều, sắc hồng dịu nhẹ dễ phối cùng nhiều loại hoa khác.",
                price: 95000,
                productType: "INDIVIDUAL_FLOWER",
                stock: 40,
                availability: "AVAILABLE",
                status: "Available",
                category: vaseFlowers._id,
                image: "/uploads/1797303654236_65825131998136103_5756597999500231213_a5a6ec727d3df1c236ed1e2199345719.jpg"
            },
            {
                name: "Bình Cành Đào Tết Trang Trí Quạt & Đèn Lồng Đỏ",
                description: "Bình gốm cắm cành đào nụ đón xuân, điểm xuyết quạt giấy đỏ, đèn lồng mini và dải ruy băng đỏ mang không khí Tết cổ truyền.",
                price: 1550000,
                stock: 6,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570752_65825131998136103_5756597999500231213_dd7721b743a6f944c4c4b5d8429cd320.jpg"
            },
            {
                name: "Chậu Lan Hồ Điệp Đốm Hồng Chơi Tết",
                description: "Chậu sứ men lam hoa văn cổ điển trồng lan hồ điệp đốm hồng tím phối gỗ lũa, cành liễu uốn và dây tua rua chúc xuân.",
                price: 2400000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570796_65825131998136103_5756597999500231213_82ca3dac0d7a3fab2f6e2374633abe6b.jpg"
            },
            {
                name: "Chậu Quất Mini Tài Lộc Đón Tết",
                description: "Chậu quất sai quả xanh vàng trĩu cành bọc giấy đỏ buộc dây cói, treo thẻ chữ Phúc và nơ ruy băng đỏ mang ý nghĩa sung túc.",
                price: 1250000,
                stock: 8,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570821_65825131998136103_5756597999500231213_8829b35e6b33716e00b54a0a36ae27c8.jpg"
            },
            {
                name: "Bình Sứ Lan Hồ Điệp Hồng & Loa Kèn Đỏ Tết Ta",
                description: "Bình sứ men lam viền vàng cắm hoa lan hồ điệp hồng phớt, loa kèn đỏ, đào đông đỏ, cẩm tú cầu và hồng môn trắng kèm thẻ Tết Ta.",
                price: 2800000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570839_65825131998136103_5756597999500231213_7a8d2a97e406a9a7c32d55687ed4f9c1.jpg"
            },
            {
                name: "Bình Gốm Vàng Hoa Loa Kèn Đỏ & Đào Đông Phú Quý",
                description: "Bình gốm vàng họa tiết chim công sang trọng cắm hoa loa kèn đỏ nhung kết hợp cành đào đông đỏ rực và phụ kiện tua rua may mắn.",
                price: 2600000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570854_65825131998136103_5756597999500231213_b4941e39438582cdfcd452ee7b02bfeb.jpg"
            },
            {
                name: "Chóe Sứ Men Lam Hoa Loa Kèn Đỏ & Hồ Điệp Hồng",
                description: "Chóe sứ nắp men lam cắm hoa loa kèn đỏ nhung, lan hồ điệp hồng phớt rủ, đào đông đỏ và tuyết mai trắng thanh tao.",
                price: 2750000,
                stock: 4,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570872_65825131998136103_5756597999500231213_096da5314437d339db23299b806d0bf5.jpg"
            },
            {
                name: "Bình Sứ Địa Lan Vàng & Tuyết Mai Xuân",
                description: "Bình sứ men lam cắm hoa địa lan vàng rực rỡ kết hợp đào đông đỏ, cành liên kiều vàng, cúc ping pong và quạt giấy đỏ.",
                price: 2500000,
                stock: 5,
                availability: "AVAILABLE",
                status: "Available",
                category: eventFlowerCategories[0]._id,
                image: "/uploads/1797304570888_65825131998136103_5756597999500231213_4ddc1a4b9b809640a9376dda58bcc351.jpg"
            }
        ]);

        console.log("Seed data created successfully!");
        console.log("Admin: admin@bloomify.com / 123456");
        console.log("Customer: customer@bloomify.com / 123456");
    } catch (error) {
        console.error("Seed failed:", error);
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected!");
    }
};

seedDatabase();
