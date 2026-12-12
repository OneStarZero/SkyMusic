#!/data/data/com.termux/files/usr/bin/bash

echo "🔄 正在从 GitHub 拉取所有最新提交记录..."
git fetch origin

echo ""
echo "=================================================="
echo "📜 最近的 20 个提交记录："
echo "=================================================="
# 显示提交哈希、日期、提交信息
git log --oneline --format="%h  %ad  %s" --date=short -n 20

echo "=================================================="
echo ""

# 提示用户输入
read -p "👉 请输入你想恢复的提交哈希值（如 1a3e8a8），或直接回车取消: " COMMIT_HASH

if [ -z "$COMMIT_HASH" ]; then
    echo "已取消操作。"
    exit 0
fi

# 验证输入的哈希值是否存在
if ! git cat-file -e "$COMMIT_HASH^{commit}" 2>/dev/null; then
    echo "❌ 错误：未找到该提交，请确认哈希值是否正确。"
    exit 1
fi

echo ""
echo "⚠️ 你选择了提交: $COMMIT_HASH"
echo "⚠️ 接下来，本地当前所有的未提交修改都将被【彻底覆盖】！"
read -p "确认要覆盖本地代码吗？(y/N): " CONFIRM

if [[ "$CONFIRM" =~ ^[Yy]$ ]]; then
    echo "🔄 正在重置本地代码..."
    
    # 1. 强制将本地工作区重置到选中的提交
    git reset --hard "$COMMIT_HASH"
    
    # 2. 如果当前处于游离状态，切出一个新分支防止丢失
    git checkout -b restore-temp
    
    # 3. 将新分支重置到刚才选的提交
    git reset --hard "$COMMIT_HASH"

    echo "✅ 恢复完成！"
    echo "💡 提示：你当前处于新分支 `restore-temp` 上。"
    echo "如果你想把当前的代码作为主分支推送到远端，请执行："
    echo "  git push -f origin restore-temp:main"
else
    echo "已取消覆盖操作。"
fi