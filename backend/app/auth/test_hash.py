from app.auth.security import get_password_hash, verify_password


def main() -> None:
    password = "Velora@123"
    hashed = get_password_hash(password)

    print("Original Password :", password)
    print("Hashed Password   :", hashed)

    print("\nVerification Tests")
    print("-------------------")
    print("Correct Password :", verify_password(password, hashed))
    print("Wrong Password   :", verify_password("WrongPassword", hashed))


if __name__ == "__main__":
    main()
