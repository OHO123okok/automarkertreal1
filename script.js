// ==========================================
// 1. CẤU HÌNH FIREBASE VÀ DỮ LIỆU LOCAL
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyD9U6Ip3uAv2DVxPaWHQWEa7SzyhOxst0g",
    authDomain: "manchester-city-ac25a.firebaseapp.com",
    projectId: "manchester-city-ac25a",
    storageBucket: "manchester-city-ac25a.firebasestorage.app",
    messagingSenderId: "1058627877755",
    appId: "1:1058627877755:web:5aaaf8afac14d3df229bde"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const googleProvider = new firebase.auth.GoogleAuthProvider();

// Database giả lập mặc định
const defaultCars = [
    { id: 1, brand: "Toyota", model: "Camry [HOT]", price: 1200, type: "Mới 100%", fuel: "Xăng", gear: "Tự động", img: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800", seller: "Toyota Official", isApproved: false},
    { id: 2, brand: "VinFast", model: "VF 8 [HOT]", price: 1090, type: "Mới 100%", fuel: "Điện", gear: "Tự động", img: "https://images.unsplash.com/photo-1678125895788-b2ef32cb28d4?w=800", seller: "VinFast Store", isApproved: false },
    { id: 3, brand: "Ford", model: "Ranger", price: 850, type: "Xe Cũ", fuel: "Dầu", gear: "Tự động", img: "https://images.unsplash.com/photo-1551522435-a13afa10f103?w=800", seller: "Trần Văn A", isApproved: false },
    { id: 4, brand: "Mercedes", model: "C200", price: 1500, type: "Xe Cũ", fuel: "Xăng", gear: "Tự động", img: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800", seller: "Auto Premium", isApproved: false }
];

// CHUẨN HÓA DỮ LIỆU TỪ TRANG ĐĂNG TIN VÀO
// CHUẨN HÓA DỮ LIỆU TỪ TRANG ĐĂNG TIN VÀO
let rawCars = JSON.parse(localStorage.getItem('automarket_cars'));
if (!rawCars || rawCars.length === 0) rawCars = defaultCars;

let carsDB = rawCars.map(c => ({
    ...c,
    id: Number(c.id), 
    price: parseInt(c.price) || 0, 
    type: c.type || c.status || "Xe Cũ", 
    // SỬA TẠI ĐÂY: Xe do người dùng đăng (không có sẵn trường isApproved) mặc định sẽ là false (Chờ duyệt)
    isApproved: c.isApproved === undefined ? false : c.isApproved 
}));
localStorage.setItem('automarket_cars', JSON.stringify(carsDB));

let cartDB = JSON.parse(localStorage.getItem('automarket_cart')) || [];
let currentUser = null;

// ==========================================
// 2. KHỞI TẠO ỨNG DỤNG VÀ UI
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    
    // --- TIỆN ÍCH ---
    window.showToast = function(msg, type = 'success') {
        const box = document.createElement('div');
        box.className = `toast-msg ${type === 'error' ? 'toast-error' : ''}`;
        box.innerHTML = type === 'success' ? `<i class="fa-solid fa-circle-check"></i> ${msg}` : `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`;
        document.getElementById('toastContainer').appendChild(box);
        setTimeout(() => box.remove(), 3000);
    }

    // --- MOBILE MENU ---
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if(mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            const navLinks = document.querySelector('.nav-links');
            if(navLinks) navLinks.classList.toggle('active');
        });
    }

    // --- RENDER HTML THẺ XE (Dùng chung cho cả 2 trang) ---
    function generateCarCardHTML(car) {
        const displayModel = car.model.replace('[HOT]', '<span style="color: #ff4d00; font-weight: bold;">[HOT]</span>');
        const fuel = car.fuel || "Xăng";
        const gear = car.gear || "Tự động";
        return `
            <div class="car-card-pro" onclick="openDetail(${car.id})">
                <div class="car-image-box">
                    <img src="${car.img}" onerror="this.src='https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800'">
                    <span class="car-tag">${car.type}</span>
                </div>
                <div class="car-details-content">
                    <h3 class="car-title-pro">${car.brand} ${displayModel}</h3>
                    <div class="car-price-pro">${Number(car.price).toLocaleString('vi-VN')} Triệu VND</div>
                    <div class="car-specs-mini">
                        <div class="spec-item"><i class="fa-solid fa-gas-pump"></i> ${fuel}</div>
                        <div class="spec-item"><i class="fa-solid fa-gears"></i> ${gear}</div>
                    </div>
                    <button class="btn-view-detail">Xem Chi Tiết</button>
                </div>
            </div>
        `;
    }

    // --- PHÂN LUỒNG RENDER: TRANG CHỦ vs TRANG CARS ---
    const indexGrid = document.getElementById('carsGrid'); // Tồn tại ở index.html
    const carsListGrid = document.getElementById('carsListGrid'); // Tồn tại ở cars.html

    if (indexGrid) {
        // TRANG CHỦ: Chỉ hiển thị 4 xe HOT hoặc xe mới nhất
        const approvedCars = carsDB.filter(c => c.isApproved).slice(0, 4);
        indexGrid.innerHTML = approvedCars.map(car => generateCarCardHTML(car)).join('');
    }

    if (carsListGrid) {
        // TRANG CARS: Hiển thị tất cả và chạy bộ lọc
        window.renderAllCars = function(data) {
            const approvedCars = data.filter(c => c.isApproved);
            if(approvedCars.length === 0) {
                carsListGrid.innerHTML = `<div style="grid-column: span 3; text-align: center; padding: 50px 0; color: #64748b;"><h3>Không tìm thấy xe phù hợp</h3></div>`;
                return;
            }
            carsListGrid.innerHTML = approvedCars.map(car => generateCarCardHTML(car)).join('');
        };
        renderAllCars(carsDB);

        // Logic bộ lọc
        window.filterCars = function() {
            const searchName = document.getElementById('searchName').value.toLowerCase().trim();
            const filterBrand = document.getElementById('filterBrand').value;
            const filterPrice = document.getElementById('filterPrice').value;

            const filteredResult = carsDB.filter(car => {
                const matchesSearch = car.brand.toLowerCase().includes(searchName) || car.model.toLowerCase().includes(searchName);
                const matchesBrand = filterBrand === "" || car.brand === filterBrand;
                let matchesPrice = true;
                const price = Number(car.price);
                if (filterPrice === "under-500") matchesPrice = price < 500;
                else if (filterPrice === "500-1000") matchesPrice = price >= 500 && price <= 1000;
                else if (filterPrice === "1000-2000") matchesPrice = price > 1000 && price <= 2000;
                else if (filterPrice === "over-2000") matchesPrice = price > 2000;

                return matchesSearch && matchesBrand && matchesPrice;
            });
            renderAllCars(filteredResult);
        }

        document.getElementById('searchName').addEventListener('input', filterCars);
        document.getElementById('filterBrand').addEventListener('change', filterCars);
        document.getElementById('filterPrice').addEventListener('change', filterCars);
    }


    // ==========================================
    // 3. CHI TIẾT XE (MODAL)
    // ==========================================
    const detailModal = document.getElementById('carDetailModal');
    let currentCarSelected = null;

    window.openDetail = function(id) {
        currentCarSelected = carsDB.find(c => Number(c.id) === Number(id));
        if(!currentCarSelected) return;

        document.getElementById('modalImg').src = currentCarSelected.img;
        document.getElementById('modalBrand').innerText = currentCarSelected.brand;
        document.getElementById('modalTitle').innerHTML = `${currentCarSelected.brand} ${currentCarSelected.model.replace('[HOT]', '<span style="color: #ff4d00;">[HOT]</span>')}`;
        document.getElementById('modalPrice').innerText = `${Number(currentCarSelected.price).toLocaleString('vi-VN')} Triệu VND`;
        document.getElementById('modalFuel').innerText = currentCarSelected.fuel || 'Xăng';
        document.getElementById('modalGear').innerText = currentCarSelected.gear || 'Tự động';
        document.getElementById('modalStatus').innerText = currentCarSelected.type || 'Chờ duyệt';
        document.getElementById('modalSeller').innerText = currentCarSelected.seller || 'Người bán cá nhân';

        detailModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    };

    const closeDetailBtn = document.getElementById('closeDetailBtn');
    if(closeDetailBtn) closeDetailBtn.addEventListener('click', () => { detailModal.classList.remove('show'); document.body.style.overflow = 'auto'; });
    if(detailModal) detailModal.addEventListener('click', e => { if(e.target === detailModal) closeDetailBtn.click(); });

    // ==========================================
    // 4. GIỎ HÀNG (MODAL DÙNG CHUNG)
    // ==========================================
    const cartModal = document.getElementById('cartModal');
    
    function updateCartCount() {
    const countBadge = document.getElementById('cartCount');
    if(countBadge) {
        // Tính tổng số lượng của tất cả các xe cộng lại
        const totalQty = cartDB.reduce((sum, item) => sum + (item.quantity || 1), 0);
        countBadge.innerText = totalQty;
    }
}

// HÀM RENDER GIỎ HÀNG MỚI: Tích hợp ô tùy chọn số lượng
window.renderCartModal = function() {
    updateCartCount();
    const cartItemsList = document.getElementById('cartItemsList');
    const cartTotalPrice = document.getElementById('cartTotalPrice');
    if(!cartItemsList) return;
    cartItemsList.innerHTML = '';

    if (cartDB.length === 0) {
        cartItemsList.innerHTML = `<div style="text-align: center; padding: 30px 0; color: #64748b;">Giỏ hàng đang trống</div>`;
        cartTotalPrice.innerText = '0 VND';
        return;
    }

    let totalMoney = 0;
    cartDB.forEach((car, index) => {
        const qty = car.quantity !== undefined ? car.quantity : 1; 
        const itemTotal = Number(car.price) * qty;
        totalMoney += itemTotal;
        
        cartItemsList.insertAdjacentHTML('beforeend', `
            <div style="display: flex; align-items: center; gap: 15px; padding-bottom: 15px; border-bottom: 1px solid #f1f5f9;">
                <img src="${car.img}" style="width: 80px; height: 55px; object-fit: cover; border-radius: 8px;">
                <div style="flex-grow: 1;">
                    <h4 style="margin: 0 0 5px 0; font-size: 15px; color: #0f172a;">${car.brand} ${car.model.replace('[HOT]','')}</h4>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 5px;">
                        <span style="color: #ff4d00; font-weight: 700;">${Number(car.price).toLocaleString('vi-VN')} Triệu</span>
                        
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 12px; color: #64748b; font-weight: 600;">SL:</span>
                            <input type="number" min="0" value="${qty}" 
                                oninput="window.changeCartQty(${index}, this.value)" 
                                style="width: 55px; padding: 3px 5px; text-align: center; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600; color: #0f172a; outline: none;">
                        </div>
                    </div>
                </div>
                <button onclick="removeFromCart(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 16px;"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        `);
    });
    cartTotalPrice.innerText = (totalMoney * 1000000).toLocaleString('vi-VN') + ' VND';
}

// LÀM MỚI: Hàm xử lý thay đổi số lượng trực tiếp khi gõ hoặc bấm mũi tên tăng giảm
window.changeCartQty = function(index, value) {
    let newQty = parseInt(value);
    
    // Nếu người dùng xóa trống ô hoặc nhập số âm, mặc định đưa về số lượng bằng 0
    if (isNaN(newQty) || newQty < 0) {
        newQty = 0;
    }
    
    // Cập nhật số lượng mới vào mảng dữ liệu xe tương ứng
    cartDB[index].quantity = newQty;
    
    // Đồng bộ lại vào LocalStorage hệ thống và cập nhật giao diện tiền tệ tức thì
    localStorage.setItem('automarket_cart', JSON.stringify(cartDB));
    renderCartModal();
};

    window.removeFromCart = function(index) {
        cartDB.splice(index, 1);
        localStorage.setItem('automarket_cart', JSON.stringify(cartDB));
        renderCartModal(); showToast("Đã xóa xe khỏi giỏ hàng!");
    }

    // Các nút bấm tương tác
    document.getElementById('cartBtn')?.addEventListener('click', (e) => { e.preventDefault(); renderCartModal(); cartModal.classList.add('show'); document.body.style.overflow = 'hidden';});
    document.getElementById('closeCartBtn')?.addEventListener('click', () => { cartModal.classList.remove('show'); document.body.style.overflow = 'auto'; });
    
    document.getElementById('btnAddCartModal')?.addEventListener('click', () => {
    if(!currentUser) return showToast("Vui lòng đăng nhập!", "error");
    if(currentCarSelected) { 
        // Kiểm tra xem xe này đã có trong giỏ chưa
        const existingItem = cartDB.find(item => Number(item.id) === Number(currentCarSelected.id));
        if (existingItem) {
            existingItem.quantity = (existingItem.quantity || 1) + 1; // Tăng số lượng lên 1
        } else {
            currentCarSelected.quantity = 1; // Đặt số lượng ban đầu là 1
            cartDB.push({...currentCarSelected});
        }
        localStorage.setItem('automarket_cart', JSON.stringify(cartDB)); 
        renderCartModal(); 
        showToast("Đã thêm vào giỏ hàng!"); 
        detailModal.classList.remove('show'); 
        document.body.style.overflow = 'auto'; 
    }
});

document.getElementById('btnBuyNowModal')?.addEventListener('click', () => {
    if(!currentUser) return showToast("Vui lòng đăng nhập!", "error");
    if(currentCarSelected) { 
        // Kiểm tra xem xe này đã có trong giỏ chưa
        const existingItem = cartDB.find(item => Number(item.id) === Number(currentCarSelected.id));
        if (existingItem) {
            existingItem.quantity = (existingItem.quantity || 1) + 1;
        } else {
            currentCarSelected.quantity = 1;
            cartDB.push({...currentCarSelected});
        }
        localStorage.setItem('automarket_cart', JSON.stringify(cartDB)); 
        detailModal.classList.remove('show'); 
        renderCartModal(); 
        cartModal.classList.add('show'); 
    }
});

    document.getElementById('btnCheckout')?.addEventListener('click', () => {
        if (cartDB.length === 0) return showToast("Giỏ hàng trống!", "error");
        alert("Cảm ơn bạn! Đơn hàng đang được AutoMarket xử lý.");
        cartDB = []; localStorage.setItem('automarket_cart', JSON.stringify(cartDB)); renderCartModal(); cartModal.classList.remove('show'); document.body.style.overflow = 'auto';
    });


    // ==========================================
    // 5. ĐỒNG BỘ ĐĂNG NHẬP (AUTH) MỌI TRANG
    // ==========================================
    const authModal = document.getElementById('authModal');
    const loginBtn = document.getElementById('loginBtn');
    let isLoginMode = true;

    // Sự kiện thay đổi Auth của Firebase sẽ tự bắt trên mọi trang có nhúng script này
    // ĐỒNG BỘ TRẠNG THÁI TÀI KHOẢN
    auth.onAuthStateChanged(user => {
        if (user) {
            currentUser = user;
            const name = user.displayName || user.email.split('@')[0];
            const loginBtn = document.getElementById('loginBtn');
            if(loginBtn) loginBtn.innerHTML = `<i class="fa-solid fa-user"></i> ${name} (Thoát)`;
            
            // Quyền admin
            if (user.email === 'admin@automarket.com') {
                document.querySelectorAll('.admin-badge').forEach(link => link.classList.remove('d-none'));
                document.getElementById('adminSection')?.classList.remove('d-none');
                document.getElementById('adminManageSection')?.classList.remove('d-none');
                renderAdmin();
                renderManageProducts();
            }
        } else {
            currentUser = null;
            const loginBtn = document.getElementById('loginBtn');
            if(loginBtn) loginBtn.innerHTML = `<i class="fa-regular fa-user"></i> Đăng Nhập`;
            document.querySelectorAll('.admin-badge').forEach(link => link.classList.add('d-none'));
            document.getElementById('adminSection')?.classList.add('d-none');
            document.getElementById('adminManageSection')?.classList.add('d-none');
            
            // 🚀 CẬP NHẬT TẠI ĐÂY: Làm trống hoàn toàn giỏ hàng khi thoát tài khoản
            cartDB = [];
            localStorage.setItem('automarket_cart', JSON.stringify(cartDB));
            if (typeof renderCartModal === 'function') {
                renderCartModal(); // Làm mới giao diện giỏ hàng về trạng thái trống
            }
        }
    });

    if(loginBtn) loginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if(currentUser) auth.signOut().then(() => showToast("Đã đăng xuất"));
        else authModal.classList.add('show');
    });

    document.getElementById('closeAuthModal')?.addEventListener('click', () => authModal.classList.remove('show'));

    document.getElementById('btnSecondaryAuth')?.addEventListener('click', () => {
        isLoginMode = !isLoginMode;
        document.getElementById('authTitle').innerText = isLoginMode ? "Đăng Nhập Hệ Thống" : "Tạo Tài Khoản Mới";
        document.getElementById('btnPrimaryAuth').innerText = isLoginMode ? "Đăng Nhập" : "Tạo Tài Khoản";
        document.getElementById('btnSecondaryAuth').innerText = isLoginMode ? "Đăng Ký" : "Đăng Nhập";
    });

    document.getElementById('btnPrimaryAuth')?.addEventListener('click', () => {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        if(!email || !password) return showToast("Nhập đủ thông tin!", "error");

        if(isLoginMode) {
            auth.signInWithEmailAndPassword(email, password)
                .then(() => { showToast("Đăng nhập thành công!"); authModal.classList.remove('show'); })
                .catch(err => showToast("Sai tài khoản hoặc mật khẩu!", "error"));
        } else {
            auth.createUserWithEmailAndPassword(email, password)
                .then(() => { showToast("Đăng ký thành công!"); authModal.classList.remove('show'); })
                .catch(err => showToast("Lỗi: " + err.message, "error"));
        }
    });

    // Khởi chạy khi vào trang
    updateCartCount();
    // ==========================================
    // 6. QUẢN TRỊ ADMIN (DUYỆT TIN & QUẢN LÝ SP)
    // ==========================================
    
    // Hàm 1: Render bảng Duyệt Tin
    window.renderAdmin = function() {
        const tbody = document.getElementById('adminTableBody');
        if(!tbody) return;
        tbody.innerHTML = '';
        const pending = carsDB.filter(c => !c.isApproved);
        if(pending.length === 0) { tbody.innerHTML = '<tr><td colspan="4">Không có tin chờ duyệt.</td></tr>'; return; }
        
        pending.forEach(car => {
            tbody.insertAdjacentHTML('beforeend', `
                <tr>
                    <td><img src="${car.img}" style="width:80px; height: 50px; object-fit: cover; border-radius:8px;"></td>
                    <td><strong>${car.brand} ${car.model}</strong></td>
                    <td>${Number(car.price).toLocaleString('vi-VN')}</td>
                    <td>
                        <button class="btn-approve" onclick="approveCar(${car.id})">Duyệt</button>
                        <button class="btn-reject" onclick="rejectCar(${car.id})">Xóa</button>
                    </td>
                </tr>
            `);
        });
    }

    // Hàm 2: Render bảng Quản lý Sản Phẩm đang bán
    window.renderManageProducts = function() {
        const tbody = document.getElementById('manageTableBody');
        if(!tbody) return;
        tbody.innerHTML = '';
        const approvedCars = carsDB.filter(c => c.isApproved);
        if(approvedCars.length === 0) { tbody.innerHTML = '<tr><td colspan="4">Không có sản phẩm nào đang bán.</td></tr>'; return; }
        
        approvedCars.forEach(car => {
            tbody.insertAdjacentHTML('beforeend', `
                <tr>
                    <td><img src="${car.img}" style="width:100px; height:70px; object-fit:cover; border-radius:8px;"></td>
                    <td><strong>${car.brand} ${car.model}</strong><br><small style="color: #64748b;">ID: ${car.id}</small></td>
                    <td><input type="number" id="editPrice_${car.id}" class="price-edit-input" value="${car.price}"></td>
                    <td>
                        <button class="btn-update" onclick="updateCarPrice(${car.id})"><i class="fa-solid fa-floppy-disk"></i> Lưu</button>
                        <button class="btn-reject" onclick="deleteApprovedCar(${car.id})"><i class="fa-solid fa-trash"></i> Xóa</button>
                    </td>
                </tr>
            `);
        });
    }

    // Các hàm tương tác của Admin
    window.approveCar = function(id) {
        const car = carsDB.find(c => Number(c.id) === Number(id));
        if(car) {
            car.isApproved = true;
            localStorage.setItem('automarket_cars', JSON.stringify(carsDB));
            renderAdmin(); renderManageProducts();
            if(typeof renderAllCars === 'function') filterCars(); // Render lại trang cars
            else { const indexGrid = document.getElementById('carsGrid'); if(indexGrid) indexGrid.innerHTML = carsDB.filter(c => c.isApproved).slice(0, 4).map(car => generateCarCardHTML(car)).join(''); } // Render lại trang chủ
            showToast("Đã duyệt tin!");
        }
    };
    
    window.rejectCar = function(id) {
        carsDB = carsDB.filter(c => Number(c.id) !== Number(id));
        localStorage.setItem('automarket_cars', JSON.stringify(carsDB));
        renderAdmin(); showToast("Đã xóa tin!", "error");
    };

    window.updateCarPrice = function(id) {
        const newPrice = parseInt(document.getElementById(`editPrice_${id}`).value);
        if(!newPrice || newPrice <= 0) return showToast("Giá không hợp lệ!", "error");
        const car = carsDB.find(c => Number(c.id) === Number(id));
        if(car) {
            car.price = newPrice;
            localStorage.setItem('automarket_cars', JSON.stringify(carsDB));
            showToast("Đã cập nhật giá mới!");
        }
    };

    window.deleteApprovedCar = function(id) {
        if(confirm("Bạn có chắc chắn muốn XÓA VĨNH VIỄN sản phẩm này?")) {
            carsDB = carsDB.filter(c => Number(c.id) !== Number(id));
            localStorage.setItem('automarket_cars', JSON.stringify(carsDB));
            renderManageProducts(); 
            if(typeof renderAllCars === 'function') filterCars(); 
            else { const indexGrid = document.getElementById('carsGrid'); if(indexGrid) indexGrid.innerHTML = carsDB.filter(c => c.isApproved).slice(0, 4).map(car => generateCarCardHTML(car)).join(''); }
            showToast("Đã xóa sản phẩm!");
        }
    };

    // ĐỒNG BỘ: Cập nhật lại sự kiện OnAuthStateChanged để gọi Admin render
    auth.onAuthStateChanged(user => {
        if (user) {
            currentUser = user;
            const name = user.displayName || user.email.split('@')[0];
            const loginBtn = document.getElementById('loginBtn');
            if(loginBtn) loginBtn.innerHTML = `<i class="fa-solid fa-user"></i> ${name} (Thoát)`;
            
            // Xử lý quyền Admin
            if (user.email === 'admin@automarket.com') {
                document.querySelectorAll('.admin-badge').forEach(link => link.classList.remove('d-none'));
                document.getElementById('adminSection')?.classList.remove('d-none');
                document.getElementById('adminManageSection')?.classList.remove('d-none');
                renderAdmin();
                renderManageProducts();
            }
        } else {
            currentUser = null;
            const loginBtn = document.getElementById('loginBtn');
            if(loginBtn) loginBtn.innerHTML = `<i class="fa-regular fa-user"></i> Đăng Nhập`;
            document.querySelectorAll('.admin-badge').forEach(link => link.classList.add('d-none'));
            document.getElementById('adminSection')?.classList.add('d-none');
            document.getElementById('adminManageSection')?.classList.add('d-none');
        }
    });
    // Xử lý đăng nhập bằng Google
    document.getElementById('btnGoogle')?.addEventListener('click', () => {
        auth.signInWithPopup(googleProvider)
            .then((result) => {
                showToast("Đăng nhập Google thành công!");
                const authModal = document.getElementById('authModal');
                if(authModal) authModal.classList.remove('show');
            })
            .catch(err => {
                console.error(err);
                showToast("Lỗi đăng nhập Google: " + err.message, "error");
            });
    });
  
});