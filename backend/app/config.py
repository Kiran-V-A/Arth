from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./arthsaathi.db"
    jwt_secret: str = "dev-insecure-secret-change-in-production"
    use_mocks: bool = True
    asr_provider: str = "mock"  # mock | bhashini | sarvam
    bhashini_api_key: str = ""
    sarvam_api_key: str = ""
    gemini_api_key: str = ""


settings = Settings()
