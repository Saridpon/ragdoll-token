# Ragdoll Token

An [Owlbear Rodeo](https://www.owlbear.rodeo/) extension that sends defeated tokens tumbling across the board. Everyone in the room sees the same animation.

ส่วนเสริมสำหรับ Owlbear Rodeo ที่ทำให้โทเคนปลิวและกระเด้งไปบนแผนที่ตอนถูกจัดการ

## Install

เพิ่มส่วนเสริมใน Owlbear Rodeo ด้วยลิงก์นี้ แล้วเปิดใช้ในห้อง

```
https://saridpon.github.io/ragdoll-token/manifest.json
```

## How to use

คลิกขวาที่โทเคนตัวละคร เลือกหลายตัวพร้อมกันได้ แล้วเลือกหนึ่งแบบ

| เมนู | ผล |
| --- | --- |
| **Dramatic Destroy** | โทเคนปลิวแล้วถูกลบออกจากฉาก |
| **Dramatic Defeat** | โทเคนปลิวไปตกที่จุดใหม่ โดยข้อมูลอื่นของโทเคนยังอยู่ครบ |

โทเคนที่ล็อกหรือซ่อนอยู่จะไม่ขยับ และโทเคนจะไม่ปลิวออกนอกแผนที่ที่ยืนอยู่

## Files

| ไฟล์ | หน้าที่ |
| --- | --- |
| `menu.js` | เมนูคลิกขวาและการเล่นแอนิเมชัน |
| `board-motion.js` | คำนวณเส้นทาง การกระเด้ง และการหมุน |
| `test.mjs` | ชุดทดสอบ รันด้วย `node test.mjs` |
