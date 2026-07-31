async function testCreateUser() {
    try {
      const res = await fetch("http://localhost:3000/api/create-users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "ataullah@gmail.com",
          name: "ataullah",
        }),
      });
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testCreateUser();