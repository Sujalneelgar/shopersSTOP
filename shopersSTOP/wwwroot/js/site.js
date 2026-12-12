<script>

    function askAI() {

    var questionBox = document.getElementById("question");
    var answerBox = document.getElementById("answer");

    if (questionBox == null || answerBox == null)
    return;

    var q = questionBox.value.toLowerCase();

    if (q.includes("phone"))
    {
        answerBox.innerHTML =
        "Recommended: iPhone 17, Samsung S24";
    }
    else if (q.includes("laptop"))
    {
        answerBox.innerHTML =
        "Recommended: MacBook Air";
    }
    else if (q.includes("watch"))
    {
        answerBox.innerHTML =
        "Recommended: Smart Watch";
    }
    else
    {
        answerBox.innerHTML =
        "Try searching for phone, laptop or watch.";
    }
}

</script>