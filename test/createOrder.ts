async function testCreateOrder() {
    try {
      const res = await fetch("http://localhost:3000/api/create-orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: 1,
          email: "ataullah@gmail.com",
          items: ['hen','cow','bird'],
          total: 40,
        }),
      });
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testCreateOrder();