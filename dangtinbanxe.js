document.getElementById('btnAddCartModal')?.addEventListener('click', () => {
    if(!currentUser) return showToast("Vui lòng đăng nhập!", "error");
    if(currentCarSelected)
document.getElementById('proListingForm').addEventListener('submit', function(e) {
    e.preventDefault();

    // 1. Thu thập dữ liệu
    const newCar = {
        id: Date.now(), // Tạo ID duy nhất theo thời gian
        brand: document.getElementById('brand').value,
        model: document.getElementById('model').value,
        price: document.getElementById('price').value,
        img: document.getElementById('imageUrl').value,
        desc: document.getElementById('description').value,
        timestamp: new Date().getTime()
    };

    // LƯU DỮ LIỆU: Đẩy dữ liệu vào LocalStorage để trang chủ có thể hiển thị
    let cars = JSON.parse(localStorage.getItem('automarket_cars') || '[]');
    cars.push(newCar);
    localStorage.setItem('automarket_cars', JSON.stringify(cars));

    // 2. Phản hồi "Xịn xò" cho người dùng
    const submitBtn = document.querySelector('.btn-submit');
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang xử lý...';
    submitBtn.disabled = true;

    // 3. Giả lập thời gian tải (1.5 giây)
    setTimeout(() => {
        // Thay đổi giao diện thông báo thành công (dùng e.target để an toàn)
        e.target.innerHTML = `
            <div style="text-align:center; padding: 40px;">
                <i class="fa-solid fa-circle-check" style="font-size: 50px; color: #22c55e; margin-bottom: 20px;"></i>
                <h2 style="margin-bottom:10px;">Đăng tin thành công!</h2>
                
            </div>
        `;

        // 4. ĐỢI 2 GIÂY RỒI CHUYỂN HƯỚNG
        setTimeout(() => {
            window.location.href = 'index.html'; 
        }, 2000);

    }, 1500);
});
});