import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Конфигурация приложения"""
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-for-cats'
    DEBUG = os.environ.get('DEBUG', True)
    HOST = os.environ.get('HOST', '0.0.0.0')
    PORT = os.environ.get('PORT', 5000)

    CAT_API_KEY = os.environ.get('CAT_API_KEY', 'live_TZWYbDP0wf6JOruafkGfaGN4bNUTp2znBd4QOwIseRAopZ1DjrOkV8VgW5GbZFeg')
    CAT_API_URL = 'https://api.thecatapi.com/v1/images/search'

    MAX_VOTES = 1000
