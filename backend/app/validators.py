import re

from fastapi import HTTPException, status

MONTH_PATTERN = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def validate_month(month: str) -> str:
    """Validate YYYY-MM month format and return stripped string."""
    cleaned = month.strip()
    if not MONTH_PATTERN.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid month format. Expected YYYY-MM.",
        )
    return cleaned
