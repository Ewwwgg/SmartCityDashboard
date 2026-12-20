CREATE TABLE IF NOT EXISTS Devices (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  zone VARCHAR(100) NOT NULL,
  type ENUM('Camera', 'Lighting', 'Sensor') NOT NULL,
  status ENUM('Online', 'Offline', 'Warning') NOT NULL,
  description VARCHAR(1000) NOT NULL DEFAULT '',
  PRIMARY KEY (id),
  CHECK (CHAR_LENGTH(TRIM(name)) > 0),
  CHECK (CHAR_LENGTH(TRIM(zone)) > 0)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci
