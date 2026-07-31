async function testGetOrders() {
    try {
      const res = await fetch("http://localhost:3000/api/orders");
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testGetOrders();