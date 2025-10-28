from django import template
from datetime import timedelta
from num2words import num2words

register = template.Library()

# Filter to format timedelta
@register.filter
def format_timedelta(value):
    if isinstance(value, timedelta):
        hours, remainder = divmod(value.total_seconds(), 3600)
        minutes, seconds = divmod(remainder, 60)
        return f"{int(hours)}h {int(minutes)}m {int(seconds)}s"
    return "0h 0m 0s"

# Filter to convert numbers to words
@register.filter
def number_to_words(value):
    try:
        value = float(value)  # Ensure it's a number
        if value < 0:
            return "Negative values are not supported"
        return num2words(value, lang='en')  # Convert number to words
    except (ValueError, TypeError, IndexError):
        return "Invalid Number"

