async function testPasswordReset() {
    try {
      const res = await fetch("http://localhost:3000/api/urgent-reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: 1,
          email: "neko@example.com",
        }),
      });
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testPasswordReset();