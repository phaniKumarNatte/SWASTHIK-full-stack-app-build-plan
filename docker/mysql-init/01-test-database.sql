-- Integration tests run against their own database, never the development one.
CREATE DATABASE IF NOT EXISTS swasthik_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
GRANT ALL PRIVILEGES ON swasthik_test.* TO 'swasthik'@'%';
