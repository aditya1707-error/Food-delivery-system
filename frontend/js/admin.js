document.addEventListener('DOMContentLoaded', () => {
    loadRestaurantsForSelect();

    const restaurantForm = document.getElementById('add-restaurant-form');
    if (restaurantForm) {
        restaurantForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                name: formData.get('name'),
                address: formData.get('address'),
                phone: formData.get('phone')
            };
            try {
                await api.addRestaurant(data);
                alert('Restaurant added successfully!');
                e.target.reset();
                loadRestaurantsForSelect(); // Refresh list
            } catch (err) {
                alert(err.message);
            }
        });
    }

    const menuForm = document.getElementById('add-menu-item-form');
    if (menuForm) {
        menuForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const restaurantId = formData.get('restaurant_id');
            console.log('Submitting menu item for restaurant ID:', restaurantId); // DEBUG

            const data = {
                name: formData.get('name'),
                description: formData.get('description'),
                price: parseFloat(formData.get('price'))
            };
            console.log('Menu item data:', data); // DEBUG

            try {
                await api.addMenuItem(restaurantId, data);
                alert('Menu item added successfully!');
                e.target.reset();
            } catch (err) {
                console.error('Error adding menu item:', err); // DEBUG
                alert(err.message);
            }
        });
    }
});

async function loadRestaurantsForSelect() {
    const select = document.getElementById('restaurant-select');
    if (!select) return;

    try {
        const restaurants = await api.getRestaurants();
        select.innerHTML = '<option value="">Select Restaurant</option>' +
            restaurants.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
    } catch (err) {
        console.error('Failed to load restaurants for select:', err);
    }
}
