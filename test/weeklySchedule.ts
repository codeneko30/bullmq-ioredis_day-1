async function testWeeklySchedule() {
    try {
      const res = await fetch("http://localhost:3000/api/schedule-weekly", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: 2,
          email: "ataullah@gmail.com",
        }),
      });
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testWeeklySchedule();